import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { createUser, startListingService } from './helpers';
import { AppModule } from './../src/app.module';

describe('Offers service (e2e)', () => {
  let app: INestApplication<App>;
  let listings: Awaited<ReturnType<typeof startListingService>>;
  let listingId: string;
  const seller = createUser();
  const buyer = createUser();
  const otherBuyer = createUser();
  const stranger = createUser();

  const post = (url: string, auth: string, body: object = {}) =>
    request(app.getHttpServer())
      .post(url)
      .set('Authorization', auth)
      .send(body);
  const get = (url: string, auth: string) =>
    request(app.getHttpServer()).get(url).set('Authorization', auth);
  const place = (auth = buyer.auth, id = listingId) =>
    post('/offers', auth, { listingId: id, amountCents: 120000 });

  beforeEach(async () => {
    listings = await startListingService();
    listingId = listings.add(seller.id);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    listings.close();
  });

  it('places an offer that only the buyer and seller can see', async () => {
    const { body } = await place().expect(201);
    expect(body).toMatchObject({
      listingId,
      buyerId: buyer.id,
      sellerId: seller.id,
      amountCents: 120000,
      status: 'pending',
    });
    await get(`/offers/${body.id}`, buyer.auth).expect(200, body);
    await get(`/offers/${body.id}`, seller.auth).expect(200, body);
    await get(`/offers/${body.id}`, stranger.auth).expect(404);
  });

  it('requires a token', async () => {
    await request(app.getHttpServer()).get('/offers/sent').expect(401);
    await request(app.getHttpServer()).post('/offers').send({}).expect(401);
  });

  it('refuses offers that make no sense', async () => {
    await post('/offers', buyer.auth, { listingId, amountCents: 0 }).expect(
      400,
    );
    await place(seller.auth).expect(403);
    await place(buyer.auth, randomUUID()).expect(404);
    listings.markSold(listingId);
    await place().expect(409);
  });

  it('answers 503 when the listing service is down', async () => {
    listings.close();
    await place().expect(503);
  });

  it('allows one pending offer per buyer, and a new one after withdrawing', async () => {
    const { body } = await place().expect(201);
    await place().expect(409);
    await post(`/offers/${body.id}/withdraw`, seller.auth).expect(403);
    const res = await post(`/offers/${body.id}/withdraw`, buyer.auth);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('withdrawn');
    await post(`/offers/${body.id}/accept`, seller.auth).expect(409);
    await place().expect(201);
  });

  it('lets only the seller reject an offer', async () => {
    const { body } = await place().expect(201);
    await post(`/offers/${body.id}/reject`, buyer.auth).expect(403);
    await post(`/offers/${body.id}/reject`, stranger.auth).expect(404);
    const res = await post(`/offers/${body.id}/reject`, seller.auth);
    expect(res.body.status).toBe('rejected');
    await post(`/offers/${body.id}/withdraw`, buyer.auth).expect(409);
  });

  it('accepting one offer rejects the others on that listing', async () => {
    const otherListing = listings.add(seller.id);
    const { body: winner } = await place().expect(201);
    const { body: loser } = await place(otherBuyer.auth).expect(201);
    const { body: unrelated } = await place(buyer.auth, otherListing).expect(
      201,
    );

    await post(`/offers/${winner.id}/accept`, buyer.auth).expect(403);
    const res = await post(`/offers/${winner.id}/accept`, seller.auth);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('accepted');

    const status = async (id: string) =>
      (await get(`/offers/${id}`, seller.auth).expect(200)).body.status;
    expect(await status(loser.id)).toBe('rejected');
    expect(await status(unrelated.id)).toBe('pending');
    await place(stranger.auth).expect(409);
  });

  it('refuses to accept an offer once the listing is sold', async () => {
    const { body } = await place().expect(201);
    listings.markSold(listingId);
    await post(`/offers/${body.id}/accept`, seller.auth).expect(409);
  });

  it('lists sent and received offers', async () => {
    const otherListing = listings.add(seller.id);
    await place().expect(201);
    await place(buyer.auth, otherListing).expect(201);
    await place(otherBuyer.auth).expect(201);

    const total = async (url: string, auth: string) =>
      (await get(url, auth).expect(200)).body.total;
    expect(await total('/offers/sent', buyer.auth)).toBe(2);
    expect(await total('/offers/received', buyer.auth)).toBe(0);
    expect(await total('/offers/received', seller.auth)).toBe(3);
    expect(
      await total(`/offers/received?listingId=${listingId}`, seller.auth),
    ).toBe(2);
  });
});
