import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

process.env.DATABASE_PATH = ':memory:';
process.env.JWT_SECRET = 'test-only-secret-of-at-least-32-bytes';

import { AppModule } from './../src/app.module';

describe('Account service (e2e)', () => {
  let app: INestApplication<App>;
  const sara = {
    email: 'sara@example.com',
    displayName: 'Sara',
    password: 'correct horse battery',
  };

  const signUp = (body: object = sara) =>
    request(app.getHttpServer()).post('/auth/sign-up').send(body);
  const signIn = (password = sara.password, email = sara.email) =>
    request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email, password });
  const authHeader = async () => {
    const res = await signIn().expect(200);
    return `Bearer ${res.body.accessToken}`;
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      // The real hash is slow on purpose; tests use a cheap one.
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    await signUp().expect(201);
  });

  afterEach(() => app.close());

  it('never returns the password hash', async () => {
    const created = await signUp({ ...sara, email: 'omar@example.com' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ email: 'omar@example.com' });
    expect(JSON.stringify(created.body)).not.toContain('scrypt');

    const me = await request(app.getHttpServer())
      .get('/accounts/me')
      .set('Authorization', await authHeader())
      .expect(200);
    expect(me.body).toMatchObject({ email: sara.email, displayName: 'Sara' });
    expect(me.body).not.toHaveProperty('passwordHash');
  });

  it('rejects a duplicate email, whatever its case', async () => {
    await signUp({ ...sara, email: 'SARA@example.com' }).expect(409);
  });

  it('rejects invalid sign-ups', async () => {
    await signUp({ ...sara, email: 'nope' }).expect(400);
    await signUp({ ...sara, password: 'short' }).expect(400);
  });

  it('rejects wrong passwords and unknown emails the same way', async () => {
    const wrong = await signIn('not the password').expect(401);
    const unknown = await signIn(sara.password, 'nobody@example.com').expect(
      401,
    );
    expect(unknown.body).toEqual(wrong.body);
  });

  it('requires a token to view the account', async () => {
    await request(app.getHttpServer()).get('/accounts/me').expect(401);
    await request(app.getHttpServer())
      .get('/accounts/me')
      .set('Authorization', 'Bearer nonsense')
      .expect(401);
  });

  it('updates the account', async () => {
    const auth = await authHeader();
    await signUp({ ...sara, email: 'omar@example.com' }).expect(201);
    const patch = (body: object) =>
      request(app.getHttpServer())
        .patch('/accounts/me')
        .set('Authorization', auth)
        .send(body);

    const res = await patch({ displayName: 'Sara A.' }).expect(200);
    expect(res.body).toMatchObject({
      displayName: 'Sara A.',
      email: sara.email,
    });
    await patch({ email: 'omar@example.com' }).expect(409);
    await patch({ passwordHash: 'x' }).expect(400);
    // Updating the profile must leave the password alone.
    await signIn().expect(200);
  });

  it('changes the password', async () => {
    const auth = await authHeader();
    const change = (currentPassword: string) =>
      request(app.getHttpServer())
        .put('/accounts/me/password')
        .set('Authorization', auth)
        .send({ currentPassword, newPassword: 'a brand new password' });

    await change('wrong').expect(401);
    await change(sara.password).expect(204);
    await signIn().expect(401);
    await signIn('a brand new password').expect(200);
  });

  it('deletes the account and stops its token working', async () => {
    const auth = await authHeader();
    const remove = (password?: string) =>
      request(app.getHttpServer())
        .delete('/accounts/me')
        .set('Authorization', auth)
        .send({ password });

    await remove().expect(400);
    await remove('wrong').expect(401);
    await remove(sara.password).expect(204);
    await request(app.getHttpServer())
      .get('/accounts/me')
      .set('Authorization', auth)
      .expect(401);
  });

  it('limits sign-in attempts', async () => {
    for (let i = 0; i < 10; i++) await signIn('wrong').expect(401);
    await signIn().expect(429);
  });
});
