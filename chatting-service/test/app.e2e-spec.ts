import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { createUser, startListingService } from './helpers';
import { AppModule } from './../src/app.module';

describe('Chatting service (e2e)', () => {
  let app: INestApplication<App>;
  let listings: Awaited<ReturnType<typeof startListingService>>;
  let listingId: string;
  const seller = createUser();
  const buyer = createUser();
  const otherBuyer = createUser();

  const post = (url: string, auth: string, body: object) =>
    request(app.getHttpServer())
      .post(url)
      .set('Authorization', auth)
      .send(body);
  const get = (url: string, auth: string) =>
    request(app.getHttpServer()).get(url).set('Authorization', auth);
  const start = (auth = buyer.auth, id = listingId) =>
    post('/conversations', auth, { listingId: id });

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

  it('starts one conversation per buyer and listing', async () => {
    const [first, second] = await Promise.all([start(), start()]);
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      listingId,
      buyerId: buyer.id,
      sellerId: seller.id,
    });
    expect(second.body.id).toBe(first.body.id);

    const other = await start(otherBuyer.auth).expect(200);
    expect(other.body.id).not.toBe(first.body.id);
  });

  it('refuses conversations that make no sense', async () => {
    await start(seller.auth).expect(403);
    await start(buyer.auth, randomUUID()).expect(404);
    await start(buyer.auth, 'nonsense').expect(400);
    listings.close();
    await start().expect(503);
  });

  it('requires a token', async () => {
    await request(app.getHttpServer()).get('/conversations').expect(401);
  });

  it('lets both sides send and read messages, newest first', async () => {
    const { body: chat } = await start().expect(200);
    const url = `/conversations/${chat.id}/messages`;
    await post(url, buyer.auth, { text: 'Is it available?' }).expect(201);
    await post(url, seller.auth, { text: 'Yes' }).expect(201);
    await post(url, buyer.auth, { text: '   ' }).expect(400);

    for (const { auth } of [buyer, seller]) {
      const { body } = await get(url, auth).expect(200);
      expect(body.total).toBe(2);
      expect(body.items).toMatchObject([
        { text: 'Yes', senderId: seller.id },
        { text: 'Is it available?', senderId: buyer.id },
      ]);
    }
  });

  it('keeps conversations private', async () => {
    const { body: chat } = await start().expect(200);
    const url = `/conversations/${chat.id}/messages`;
    await get(url, otherBuyer.auth).expect(404);
    await post(url, otherBuyer.auth, { text: 'hi' }).expect(404);
    const { body } = await get('/conversations', otherBuyer.auth).expect(200);
    expect(body.total).toBe(0);
  });

  it('lists conversations with the latest activity first', async () => {
    const { body: first } = await start().expect(200);
    const { body: second } = await start(otherBuyer.auth).expect(200);
    await new Promise((done) => setTimeout(done, 5));
    await post(`/conversations/${first.id}/messages`, buyer.auth, {
      text: 'hello',
    }).expect(201);

    const { body } = await get('/conversations', seller.auth).expect(200);
    expect(body.items.map((item: { id: string }) => item.id)).toEqual([
      first.id,
      second.id,
    ]);
  });
});
