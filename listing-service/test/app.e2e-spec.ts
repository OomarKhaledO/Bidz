import { createHmac, randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

const secret = 'test-only-secret-of-at-least-32-bytes';
process.env.DATABASE_PATH = ':memory:';
process.env.JWT_SECRET = secret;

import { AppModule } from './../src/app.module';

/** Signs a token the way account-service does. */
function tokenFor(sub: string, overrides: object = {}, key = secret) {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const body = [
    encode({ alg: 'HS256', typ: 'JWT' }),
    encode({
      sub,
      iss: 'account-service',
      aud: 'e-market',
      iat: now,
      exp: now + 60,
      ...overrides,
    }),
  ].join('.');
  const signature = createHmac('sha256', key).update(body).digest('base64url');
  return `Bearer ${body}.${signature}`;
}

describe('Listing service (e2e)', () => {
  let app: INestApplication<App>;
  const sellerId = randomUUID();
  const seller = tokenFor(sellerId);
  const stranger = tokenFor(randomUUID());
  const bike = {
    title: 'Road bike',
    description: 'Ridden twice',
    priceCents: 150000,
    category: 'sports',
    condition: 'used',
  };

  const http = () => request(app.getHttpServer());
  const create = (body: object = bike, auth = seller) =>
    http().post('/listings').set('Authorization', auth).send(body);

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  it('creates a listing for the signed-in seller and shows it to anyone', async () => {
    const { body } = await create().expect(201);
    expect(body).toMatchObject({ ...bike, sellerId, status: 'active' });

    const details = await http().get(`/listings/${body.id}`).expect(200);
    expect(details.body).toEqual(body);
  });

  it('rejects invalid listings', async () => {
    await create({ ...bike, priceCents: -1 }).expect(400);
    await create({ ...bike, sellerId: randomUUID() }).expect(400);
  });

  it('rejects missing, forged, expired and foreign tokens', async () => {
    await http().post('/listings').send(bike).expect(401);
    const bad = [
      tokenFor(sellerId, {}, 'some-other-secret-of-at-least-32-bytes'),
      tokenFor(sellerId, { exp: 1 }),
      tokenFor(sellerId, { iss: 'someone-else' }),
      tokenFor(sellerId, { aud: 'another-app' }),
    ];
    for (const token of bad) await create(bike, token).expect(401);
  });

  it('lets only the seller edit or delete a listing', async () => {
    const { body } = await create().expect(201);
    const url = `/listings/${body.id}`;

    await http().patch(url).send({ priceCents: 1 }).expect(401);
    await http()
      .patch(url)
      .set('Authorization', stranger)
      .send({ priceCents: 1 })
      .expect(403);
    await http().delete(url).set('Authorization', stranger).expect(403);

    const edited = await http()
      .patch(url)
      .set('Authorization', seller)
      .send({ priceCents: 120000 })
      .expect(200);
    expect(edited.body).toMatchObject({ ...bike, priceCents: 120000 });

    await http().delete(url).set('Authorization', seller).expect(204);
    await http().get(url).expect(404);
  });

  it('hides sold listings from the public list but not from the seller', async () => {
    const { body: sold } = await create().expect(201);
    const { body: active } = await create().expect(201);
    await create(bike, stranger).expect(201);
    await http()
      .patch(`/listings/${sold.id}`)
      .set('Authorization', seller)
      .send({ status: 'sold' })
      .expect(200);

    const all = await http().get('/listings').expect(200);
    const ids = all.body.items.map((item: { id: string }) => item.id);
    expect(all.body.total).toBe(2);
    expect(ids).toContain(active.id);
    expect(ids).not.toContain(sold.id);

    const mine = await http()
      .get('/listings/mine')
      .set('Authorization', seller)
      .expect(200);
    expect(mine.body.total).toBe(2);
    await http().get('/listings/mine').expect(401);
  });

  it('splits the list into pages', async () => {
    for (let i = 0; i < 3; i++) await create().expect(201);
    const first = await http().get('/listings?limit=2').expect(200);
    const second = await http().get('/listings?limit=2&page=2').expect(200);
    const ids = [...first.body.items, ...second.body.items].map((i) => i.id);
    expect(new Set(ids).size).toBe(3);
    await http().get('/listings?limit=1000').expect(400);
  });

  it('answers 404 for unknown ids and 400 for malformed ones', async () => {
    await http().get(`/listings/${randomUUID()}`).expect(404);
    await http().get('/listings/123').expect(400);
  });
});
