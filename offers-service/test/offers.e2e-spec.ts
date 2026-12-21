import { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { createUser, sign, startApp, startOtherServices } from './helpers';

// The rules of CONTRACT.md section 5, against a real MongoDB and stand-ins for the other services.
describe('Offers service (e2e)', () => {
  let app: INestApplication;
  let others: Awaited<ReturnType<typeof startOtherServices>>;
  let listingId: string;
  const seller = createUser();
  const buyer = createUser();
  const otherBuyer = createUser();
  const stranger = createUser();
  const admin = createUser('admin');

  const post = (url: string, auth: string, body: object = {}) =>
    request(app.getHttpServer()).post(url).set('Authorization', auth).send(body);
  const get = (url: string, auth: string) => request(app.getHttpServer()).get(url).set('Authorization', auth);
  const place = (auth = buyer.auth, id = listingId, extra: object = {}) =>
    post('/offers', auth, { listingId: id, amountCents: 132000, ...extra });
  const webhook = (offerId: string, signature?: string) => {
    const body = JSON.stringify({ offerId });
    return request(app.getHttpServer())
      .post('/offers/webhooks/deal-completed')
      .set('Content-Type', 'application/json')
      .set('x-signature', signature ?? sign(body))
      .send(body);
  };

  beforeEach(async () => {
    others = await startOtherServices();
    listingId = others.addListing(seller.id);
    for (const user of [buyer, otherBuyer, stranger]) others.credits.set(user.id, 5);
    app = await startApp();
  });

  afterEach(async () => {
    await app.get<Connection>(getConnectionToken()).dropDatabase();
    await app.close();
    others.close();
  });

  it('places an offer in the contract format and takes 1 credit', async () => {
    const { body } = await place(buyer.auth, listingId, { message: 'Tuesday?', meetupNote: 'Korba Square' }).expect(201);
    expect(body).toEqual({
      id: expect.any(String),
      listingId,
      buyerId: buyer.id,
      sellerId: seller.id,
      amountCents: 132000,
      creditCost: 1,
      message: 'Tuesday?',
      meetupNote: 'Korba Square',
      status: 'pending',
      createdAt: expect.any(String),
    });
    expect(others.credits.get(buyer.id)).toBe(4);
    // Backend calls use a service token, not the user's.
    expect(others.callsTo('/balance/internal/spend')[0].role).toBe('service');
    expect(others.callsTo('/notifications')[0].body).toMatchObject({ userId: seller.id, link: '/offers?tab=received' });
  });

  it('fills an empty message and meetup note (rule 6)', async () => {
    const { body } = await place(buyer.auth, listingId, { message: '', meetupNote: '  ' }).expect(201);
    expect(body.message).not.toBe('');
    expect(body.meetupNote).toBe('Heliopolis, Cairo');
  });

  it('answers each broken rule with the contract status and a readable message', async () => {
    const anonymous = await request(app.getHttpServer()).get('/offers/sent').expect(401);
    expect(anonymous.body.message).toBe('Sign in first.');
    await post('/offers', buyer.auth, { listingId, amountCents: 0 }).expect(400);
    await post('/offers', buyer.auth, { listingId, amountCents: 10.5 }).expect(400);
    await place(seller.auth).expect(400);
    await place(buyer.auth, 'aaaaaaaaaaaaaaaaaaaaaaaa').expect(404);
    others.setListingStatus(listingId, 'sold');
    await place().expect(404);
    others.setListingStatus(listingId, 'active');

    others.credits.set(buyer.id, 0);
    const poor = await place().expect(402);
    expect(poor.body.message).toBe('You need at least 1 credit to place an offer. Add balance first.');
    others.credits.set(buyer.id, 1);
    await place().expect(201);
    const twice = await place().expect(409);
    expect(twice.body.message).toBe('You already have a pending offer on this listing.');
  });

  it('keeps one pending offer and takes one credit when a buyer clicks twice at once', async () => {
    const results = await Promise.all([place(), place(), place()]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409, 409]);
    expect(others.credits.get(buyer.id)).toBe(4);
    expect((await get('/offers/sent', buyer.auth)).body).toHaveLength(1);
  });

  it('lets only the buyer withdraw, and refunds the credit (rule 7)', async () => {
    const { body } = await place().expect(201);
    await post(`/offers/${body.id}/withdraw`, seller.auth).expect(403);
    const res = await post(`/offers/${body.id}/withdraw`, buyer.auth).expect(200);
    expect(res.body.status).toBe('withdrawn');
    expect(others.credits.get(buyer.id)).toBe(5);
    await post(`/offers/${body.id}/withdraw`, buyer.auth).expect(409);
    await post(`/offers/${body.id}/accept`, seller.auth).expect(409);
    await place().expect(201);
  });

  it('lets only the seller decline, refunds the buyer and tells them (rules 7 and 10)', async () => {
    const { body } = await place().expect(201);
    await post(`/offers/${body.id}/reject`, buyer.auth).expect(403);
    await post(`/offers/${body.id}/reject`, stranger.auth).expect(403);
    const res = await post(`/offers/${body.id}/reject`, seller.auth).expect(200);
    expect(res.body.status).toBe('rejected');
    expect(others.credits.get(buyer.id)).toBe(5);
    expect(others.callsTo('/notifications').at(-1)!.body).toMatchObject({ userId: buyer.id, link: '/balance' });
    await post('/offers/not-an-id/reject', seller.auth).expect(404);
  });

  it('accepts one offer per listing, creates the deal and opens the chat (rules 8 and 10)', async () => {
    const { body: first } = await place().expect(201);
    const { body: second } = await place(otherBuyer.auth).expect(201);
    await post(`/offers/${first.id}/accept`, buyer.auth).expect(403);
    const res = await post(`/offers/${first.id}/accept`, seller.auth).expect(200);
    expect(res.body.status).toBe('accepted');

    expect(others.callsTo('/deals/internal')[0].body).toMatchObject({
      offerId: first.id,
      listingId,
      buyerId: buyer.id,
      sellerId: seller.id,
      amountCents: 132000,
    });
    await new Promise((done) => setTimeout(done, 50)); // the chat is opened without waiting
    expect(others.callsTo('/conversations/internal')[0].body).toEqual({
      offerId: first.id,
      listingId,
      buyerId: buyer.id,
      sellerId: seller.id,
    });
    expect(others.callsTo('/notifications').at(-1)!.body).toMatchObject({
      userId: buyer.id,
      link: `/chatting?offerId=${first.id}&listingId=${listingId}`,
    });
    await post(`/offers/${second.id}/accept`, seller.auth).expect(409);
  });

  it('accepts only one of two offers accepted at the same moment', async () => {
    const { body: first } = await place().expect(201);
    const { body: second } = await place(otherBuyer.auth).expect(201);
    const results = await Promise.all([
      post(`/offers/${first.id}/accept`, seller.auth),
      post(`/offers/${second.id}/accept`, seller.auth),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(others.callsTo('/deals/internal')).toHaveLength(1);
  });

  it('puts the offer back to pending when the Deal service fails', async () => {
    const { body } = await place().expect(201);
    others.setDealServiceDown(true);
    await post(`/offers/${body.id}/accept`, seller.auth).expect(502);
    expect((await get('/offers/received', seller.auth)).body[0].status).toBe('pending');
  });

  it('completes an accepted offer from the signed Deal webhook and closes the others (rule 9)', async () => {
    const { body: winner } = await place().expect(201);
    const { body: loser } = await place(otherBuyer.auth).expect(201);
    await webhook(winner.id).expect(409); // still pending
    await post(`/offers/${winner.id}/accept`, seller.auth).expect(200);
    await webhook(winner.id, 'wrong').expect(401);

    const res = await webhook(winner.id).expect(200);
    expect(res.body.status).toBe('completed');
    await webhook(winner.id).expect(200); // a repeated webhook is harmless
    const received = (await get('/offers/received', seller.auth)).body;
    expect(received.find((offer: { id: string }) => offer.id === loser.id).status).toBe('rejected');
    expect(others.credits.get(otherBuyer.id)).toBe(5);
  });

  it('lists sent and received offers newest first, and every offer for admins only', async () => {
    const otherListing = others.addListing(seller.id);
    const { body: a } = await place().expect(201);
    const { body: b } = await place(buyer.auth, otherListing).expect(201);
    await place(otherBuyer.auth).expect(201);

    const sent = (await get('/offers/sent', buyer.auth).expect(200)).body;
    expect(sent.map((offer: { id: string }) => offer.id)).toEqual([b.id, a.id]);
    expect((await get('/offers/received', buyer.auth)).body).toHaveLength(0);
    expect((await get('/offers/received', seller.auth)).body).toHaveLength(3);
    await get('/offers/all', buyer.auth).expect(403);
    expect((await get('/offers/all', admin.auth).expect(200)).body).toHaveLength(3);
  });
});
