import { createHmac, randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

/** Signs a token the way account-service does. */
function tokenFor(claims: object, key = process.env.JWT_SECRET!) {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const body = [
    encode({ alg: 'HS256', typ: 'JWT' }),
    encode({ aud: 'e-market', iat: now, exp: now + 60, ...claims }),
  ].join('.');
  const signature = createHmac('sha256', key).update(body).digest('base64url');
  return `${body}.${signature}`;
}

describe('Listing service (e2e)', () => {
  let app: INestApplication<App>;

  // New people and a new place in every test, so nothing needs clearing.
  let sellerId: string;
  let seller: string;
  let place: string;
  const buyer = tokenFor({
    sub: 'buyer',
    role: 'member',
    name: 'Nadia Haddad',
  });
  const admin = tokenFor({ sub: 'admin', role: 'admin', name: 'Bidz Admin' });
  const service = tokenFor({ sub: 'offers-service', role: 'service' });

  const http = () => request(app.getHttpServer());
  const send = (
    method: 'get' | 'post' | 'patch' | 'delete',
    url: string,
    token: string,
    body?: object,
  ) => http()[method](url).set('Authorization', `Bearer ${token}`).send(body);
  const camera = (changes: object = {}) => ({
    title: 'Leica M3',
    category: 'Cameras & Optics',
    condition: 'Very Good',
    priceCents: 145000,
    location: place,
    summary: 'Shutter speeds accurate.',
    history: 'Single owner since 2014',
    images: ['https://example.com/photo1.jpg'],
    ...changes,
  });
  const create = async (changes: object = {}) =>
    (await send('post', '/listings', seller, camera(changes)).expect(201)).body;
  const browse = async (query: object = {}) => {
    const { body } = await http()
      .get('/listings')
      .query({ location: place, ...query })
      .expect(200);
    expect(body.total).toBe(body.items.length);
    return body.items.map((item: { title: string }) => item.title) as string[];
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    sellerId = randomUUID();
    seller = tokenFor({ sub: sellerId, role: 'member', name: 'Claire' });
    place = `Heliopolis ${randomUUID()}`;
  });

  afterAll(() => app.close());

  it('returns the Listing format from the contract, and nothing more', async () => {
    const created = await create();
    expect(created).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{24}$/),
      title: 'Leica M3',
      category: 'Cameras & Optics',
      condition: 'Very Good',
      priceCents: 145000,
      currency: 'USD',
      location: place,
      sellerId,
      featured: false,
      offerCount: 0,
      images: ['https://example.com/photo1.jpg'],
      summary: 'Shutter speeds accurate.',
      specs: {
        History: 'Single owner since 2014',
        Included: 'As photographed',
        Meetup: place,
      },
      qa: [],
      status: 'active',
      createdAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT.*Z$/),
    });
    const { body } = await http().get(`/listings/${created.id}`).expect(200);
    expect(body).toEqual(created);
  });

  it('rejects invalid listings with readable messages', async () => {
    const bad = camera({ title: ' ', priceCents: 0, category: 'Cars' });
    const { body } = await send('post', '/listings', seller, bad).expect(400);
    expect(body.message).toEqual([
      'Add a title.',
      'Choose a category from the list.',
      'Enter an asking price above 0.',
    ]);
    await send('post', '/listings', seller, camera({ sellerId: 'x' })).expect(
      400,
    );
  });

  it('rejects missing, forged, expired and foreign tokens', async () => {
    const { body } = await http().post('/listings').send(camera()).expect(401);
    expect(body.message).toBe('Sign in first.');
    for (const token of [
      tokenFor({ sub: sellerId }, 'some-other-secret-of-at-least-32-bytes'),
      tokenFor({ sub: sellerId, exp: 1 }),
      tokenFor({ sub: sellerId, aud: 'another-app' }),
    ]) {
      await send('post', '/listings', token, camera()).expect(401);
    }
  });

  it('lets someone with an expired token keep browsing', async () => {
    const { id } = await create();
    const expired = tokenFor({ sub: 'x', role: 'admin', exp: 1 });
    await send('get', '/listings', expired).expect(200);
    await send('get', `/listings/${id}`, expired).expect(200);
    await send('delete', `/listings/${id}`, seller).expect(204);
    await send('get', `/listings/${id}`, expired).expect(404);
  });

  it('searches, filters and sorts active listings', async () => {
    await create({ title: 'Leica (boxed)', priceCents: 300 });
    await create({ title: 'Vase', category: 'Ceramics', priceCents: 100 });
    const lamp = { title: 'Lamp', condition: 'Fair', summary: 'Brass LEICA' };
    const { id } = await create({ ...lamp, priceCents: 200 });
    const sold = await create({ title: 'Gone' });
    await send('patch', `/listings/${sold.id}`, seller, { status: 'sold' });

    expect(await browse()).toEqual(['Lamp', 'Vase', 'Leica (boxed)']);
    expect(await browse({ q: 'leica' })).toEqual(['Lamp', 'Leica (boxed)']);
    expect(await browse({ q: '(BOXED)' })).toEqual(['Leica (boxed)']);
    expect(await browse({ q: 'ceram' })).toEqual(['Vase']);
    expect(await browse({ q: '.*' })).toEqual([]);
    expect(await browse({ category: 'Ceramics' })).toEqual(['Vase']);
    expect(await browse({ condition: 'Fair' })).toEqual(['Lamp']);
    expect(await browse({ location: place.toUpperCase() })).toHaveLength(3);
    expect(await browse({ maxPriceCents: 200 })).toEqual(['Lamp', 'Vase']);
    const byPrice = ['Vase', 'Lamp', 'Leica (boxed)'];
    expect(await browse({ sort: 'price-asc' })).toEqual(byPrice);
    expect(await browse({ sort: 'price-desc' })).toEqual(byPrice.reverse());
    await send('post', `/listings/${id}/offer-count`, service).expect(201);
    expect((await browse({ sort: 'offers' }))[0]).toBe('Lamp');
  });

  it('lets only the seller edit and remove a listing', async () => {
    const { id } = await create();
    const url = `/listings/${id}`;
    for (const token of [buyer, admin]) {
      const { body } = await send('patch', url, token, { title: 'x' });
      expect(body.statusCode).toBe(403);
      expect(body.message).toBe('You can only manage your own listings.');
      await send('delete', url, token).expect(403);
    }
    await send('patch', url, buyer, { status: 'sold' }).expect(403);
    const { body } = await send('patch', url, seller, { priceCents: 5 });
    expect(body).toMatchObject({ priceCents: 5, title: 'Leica M3' });

    await send('delete', url, seller).expect(204);
    await http().get(url).expect(404);
    await send('patch', url, seller, { status: 'active' }).expect(404);
    const mine = await send('get', '/listings/mine', seller).expect(200);
    expect(mine.body).toEqual([]);
  });

  it('lets an admin remove, see and restore any listing', async () => {
    const { id } = await create();
    const url = `/listings/${id}`;
    const removed = await send('patch', url, admin, { status: 'removed' });
    expect(removed.status).toBe(200);
    expect(removed.body.status).toBe('removed');
    await send('get', url, buyer).expect(404);
    await send('get', url, admin).expect(200);
    await send('patch', url, seller, { status: 'active' }).expect(404);

    await send('get', '/listings/all', buyer).expect(403);
    const all = await send('get', '/listings/all', admin).expect(200);
    expect(all.body).toContainEqual(
      expect.objectContaining({ id, status: 'removed' }),
    );
    await send('patch', url, admin, { status: 'active' }).expect(200);
    await http().get(url).expect(200);
  });

  it('takes questions from members and answers from the seller', async () => {
    const { id } = await create();
    const url = `/listings/${id}/questions`;
    await http().post(url).send({ question: 'Any haze?' }).expect(401);
    await send('post', url, buyer, { question: ' ' }).expect(400);
    const asked = await send('post', url, buyer, { question: 'Any haze?' });
    expect(asked.status).toBe(201);
    const [question] = asked.body.qa;
    expect(question).toEqual({
      id: expect.any(String),
      author: 'Nadia Haddad',
      question: 'Any haze?',
      answer: null,
    });

    const answerUrl = `${url}/${question.id}`;
    const answer = { answer: 'Clean glass.' };
    await send('patch', answerUrl, buyer, answer).expect(403);
    await send('patch', `${url}/nonsense`, seller, answer).expect(404);
    const { body } = await send('patch', answerUrl, seller, answer).expect(200);
    expect(body.id).toBe(id);
    expect(body.qa).toEqual([{ ...question, ...answer }]);
  });

  it('counts offers only for another service', async () => {
    const { id } = await create();
    const url = `/listings/${id}/offer-count`;
    await send('post', url, seller).expect(403);
    await Promise.all([1, 2, 3].map(() => send('post', url, service)));
    const { body } = await http().get(`/listings/${id}`).expect(200);
    expect(body.offerCount).toBe(3);
  });

  it('answers 404 for unknown and malformed ids', async () => {
    await http()
      .get(`/listings/${'0'.repeat(24)}`)
      .expect(404);
    await http().get('/listings/123').expect(404);
  });
});
