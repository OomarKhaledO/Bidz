import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { INestApplication } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Model } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { User } from './../src/users/user.schema';

describe('Account service (e2e)', () => {
  let app: INestApplication<App>;

  const http = () => request(app.getHttpServer());
  const get = (url: string, token: string) =>
    http().get(url).set('Authorization', `Bearer ${token}`);
  const patch = (url: string, token: string, body: object) =>
    http().patch(url).set('Authorization', `Bearer ${token}`).send(body);
  const login = (email: string, password = 'local test password') =>
    http().post('/auth/login').send({ email, password });

  // Every test signs up its own people, so nothing needs clearing in between.
  async function signUp(role: 'member' | 'admin' = 'member') {
    const person = {
      name: 'Sara Ali',
      email: `${randomUUID()}@example.com`,
      password: 'local test password',
      location: 'Maadi, Cairo',
    };
    const res = await http().post('/auth/register').send(person).expect(201);
    const token: string = res.body.accessToken;
    const me = await get('/users/me', token).expect(200);
    if (role === 'admin') {
      await app
        .get<Model<User>>(getModelToken(User.name))
        .updateOne({ email: person.email }, { role });
    }
    return { person, id: me.body.id as string, token };
  }

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      // The real hash is slow on purpose; tests use a cheap one.
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  it('returns the User format from the contract, and nothing more', async () => {
    const { person, token } = await signUp();
    const { body } = await get('/users/me', token).expect(200);
    expect(body).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{24}$/),
      name: 'Sara Ali',
      handle: '@sara_ali',
      email: person.email,
      location: 'Maadi, Cairo',
      bio: expect.any(String),
      joined: String(new Date().getUTCFullYear()),
      rating: 5,
      reviewCount: 0,
      verified: true,
      status: 'active',
      role: 'member',
    });
  });

  it('puts the user id and role in the token', async () => {
    const admin = await signUp('admin');
    const res = await login(admin.person.email).expect(200);
    expect(Object.keys(res.body)).toEqual(['accessToken']);
    const [, payload] = (res.body.accessToken as string).split('.');
    expect(
      JSON.parse(Buffer.from(payload, 'base64url').toString()),
    ).toMatchObject({ sub: admin.id, role: 'admin' });
  });

  it('rejects a duplicate email, whatever its case', async () => {
    const { person } = await signUp();
    const res = await http()
      .post('/auth/register')
      .send({ ...person, email: person.email.toUpperCase() })
      .expect(409);
    expect(res.body.message).toBe('That email is already registered.');
  });

  it('does not let anyone sign up as an admin', async () => {
    const { person } = await signUp();
    const res = await http()
      .post('/auth/register')
      .send({ ...person, email: `${randomUUID()}@example.com`, role: 'admin' })
      .expect(201);
    const me = await get('/users/me', res.body.accessToken).expect(200);
    expect(me.body.role).toBe('member');
  });

  it('answers with messages written for people', async () => {
    const res = await http().post('/auth/register').send({}).expect(400);
    expect(res.body.message).toEqual([
      'Enter your name.',
      'Enter your email.',
      'Enter a password.',
      'Enter your area.',
    ]);
    const noToken = await http().get('/users/me').expect(401);
    expect(noToken.body.message).toBe('Sign in first.');
    const badToken = await get('/users/me', 'nonsense').expect(401);
    expect(badToken.body.message).toBe(
      'Your session has ended. Sign in again.',
    );
  });

  it('rejects wrong passwords and unknown emails the same way', async () => {
    const { person } = await signUp();
    const wrong = await login(person.email, 'wrong').expect(401);
    const unknown = await login(`${randomUUID()}@example.com`).expect(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('edits the bio and nothing else', async () => {
    const { person, token } = await signUp();
    const res = await patch('/users/me', token, { bio: 'Hi' }).expect(200);
    expect(res.body).toMatchObject({ bio: 'Hi', email: person.email });
    await patch('/users/me', token, { role: 'admin' }).expect(400);
    await login(person.email).expect(200);
  });

  it('looks members up without giving away their email', async () => {
    const [a, b] = [await signUp(), await signUp()];
    const { body } = await http()
      .get(`/users?ids=${a.id},${b.id},${'0'.repeat(24)},nonsense`)
      .expect(200);
    expect(body.map((user: { id: string }) => user.id).sort()).toEqual(
      [a.id, b.id].sort(),
    );
    expect(body[0]).not.toHaveProperty('email');
    expect(body[0]).not.toHaveProperty('passwordHash');
  });

  it('lets only an admin list members and suspend them', async () => {
    const { person, id, token } = await signUp();
    const admin = await signUp('admin');
    const status = `/users/${id}/status`;

    await get('/users/all', token).expect(403);
    await patch(status, token, { status: 'suspended' }).expect(403);
    const all = await get('/users/all', admin.token).expect(200);
    expect(all.body).toContainEqual(
      expect.objectContaining({ id, email: person.email }),
    );

    const res = await patch(status, admin.token, { status: 'suspended' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('suspended');
    const refused = await login(person.email).expect(403);
    expect(refused.body.message).toBe('This account is suspended.');
    await login(person.email, 'wrong').expect(401);
    await get('/users/me', token).expect(401);

    await patch(status, admin.token, { status: 'active' }).expect(200);
    await login(person.email).expect(200);
    await patch(status, admin.token, { status: 'nonsense' }).expect(400);
    for (const unknown of ['0'.repeat(24), 'nonsense']) {
      const url = `/users/${unknown}/status`;
      await patch(url, admin.token, { status: 'active' }).expect(404);
    }
  });

  it('lets only another service set a rating', async () => {
    const { id, token } = await signUp();
    const admin = await signUp('admin');
    const url = `/users/${id}/rating`;
    const rating = { rating: 4.5, reviewCount: 2 };
    await patch(url, token, rating).expect(403);
    await patch(url, admin.token, rating).expect(403);

    const { accessToken } = await app
      .get(TokenService)
      .issue('deal-service', { claims: { role: 'service' } });
    const res = await patch(url, accessToken, rating).expect(200);
    expect(res.body).toMatchObject(rating);
    await patch(url, accessToken, { ...rating, rating: 6 }).expect(400);
    await get('/users/all', accessToken).expect(403);
  });

  it('asks Balance for welcome credits, and survives without it', async () => {
    const calls: unknown[] = [];
    const balance = createServer((req, res) => {
      let text = '';
      req.on('data', (chunk) => (text += chunk));
      req.on('end', () => {
        calls.push({ url: req.url, body: JSON.parse(text) });
        res.end('{}');
      });
    });
    await new Promise<void>((done) => balance.listen(0, '127.0.0.1', done));
    const { port } = balance.address() as AddressInfo;
    process.env.BALANCE_SERVICE_URL = `http://127.0.0.1:${port}`;
    try {
      const { id } = await signUp();
      expect(calls).toEqual([
        {
          url: '/balance/grant',
          body: expect.objectContaining({ userId: id, amount: 10 }),
        },
      ]);
      balance.closeAllConnections();
      await new Promise((done) => balance.close(done));
      await signUp();
    } finally {
      process.env.BALANCE_SERVICE_URL = '';
    }
  });

  it('limits sign-in attempts', async () => {
    const email = `${randomUUID()}@example.com`;
    for (let i = 0; i < 10; i++) await login(email).expect(401);
    await login(email).expect(429);
  });
});
