import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AdminUsersController } from './../src/admin-users/admin-users.controller';
import { AdminUsersService } from './../src/admin-users/admin-users.service';
import { AuthModule } from './../src/auth/auth.module';
import { ClientsModule } from './../src/clients/clients.module';

process.env.JWT_SECRET = 'test-secret';
process.env.FAKE_ACCOUNTS = 'true';

describe('Admin users (e2e)', () => {
  let app: INestApplication<App>;
  let memberToken: string;
  let adminToken: string;

  beforeEach(async () => {
    @Module({
      imports: [AuthModule, ClientsModule],
      controllers: [AdminUsersController],
      providers: [AdminUsersService],
    })
    class TestModule {}

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), TestModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    const jwtService = moduleFixture.get(JwtService);
    memberToken = await jwtService.signAsync({ sub: 'u_nadia', role: 'member' });
    adminToken = await jwtService.signAsync({ sub: 'u_admin', role: 'admin' });
  });

  afterEach(async () => {
    await app.close();
  });

  function asAdmin(method: 'get' | 'post', path: string) {
    return request(app.getHttpServer())[method](path).set('Authorization', 'Bearer ' + adminToken);
  }

  it('without a token gives 401', () => {
    return request(app.getHttpServer()).get('/admin/users').expect(401);
  });

  it('a member gets 403 on every admin user route', async () => {
    const auth = 'Bearer ' + memberToken;
    await request(app.getHttpServer()).get('/admin/users').set('Authorization', auth).expect(403);
    await request(app.getHttpServer())
      .post('/admin/users/u_tariq/suspend')
      .set('Authorization', auth)
      .expect(403);
    await request(app.getHttpServer())
      .post('/admin/users/u_tariq/reinstate')
      .set('Authorization', auth)
      .expect(403);
  });

  it('the admin gets all five users in the User format', async () => {
    const response = await asAdmin('get', '/admin/users').expect(200);
    expect(response.body.length).toBe(5);
    const nadia = response.body[0];
    expect(nadia.id).toBe('u_nadia');
    expect(nadia.email).toBe('nadia@bidz.example');
    expect(nadia.role).toBe('member');
    expect(nadia.status).toBe('active');
  });

  it('suspend changes the status to suspended', async () => {
    const response = await asAdmin('post', '/admin/users/u_tariq/suspend').expect(200);
    expect(response.body.id).toBe('u_tariq');
    expect(response.body.status).toBe('suspended');

    // The list shows it, and the other members stay active.
    const list = await asAdmin('get', '/admin/users').expect(200);
    const suspended = list.body.filter((user: any) => user.status === 'suspended');
    expect(suspended.length).toBe(1);
    expect(suspended[0].id).toBe('u_tariq');
  });

  it('an admin cannot be suspended (400)', async () => {
    const response = await asAdmin('post', '/admin/users/u_admin/suspend').expect(400);
    expect(response.body.message).toBe('You cannot suspend an admin.');
  });

  it('suspending a missing user gives 404', () => {
    return asAdmin('post', '/admin/users/u_999/suspend').expect(404);
  });

  it('suspending a suspended member gives 409', async () => {
    await asAdmin('post', '/admin/users/u_tariq/suspend').expect(200);
    await asAdmin('post', '/admin/users/u_tariq/suspend').expect(409);
  });

  it('reinstate puts the member back to active', async () => {
    await asAdmin('post', '/admin/users/u_tariq/suspend').expect(200);
    const response = await asAdmin('post', '/admin/users/u_tariq/reinstate').expect(200);
    expect(response.body.status).toBe('active');
  });

  it('reinstating a member who is not suspended gives 409', () => {
    return asAdmin('post', '/admin/users/u_tariq/reinstate').expect(409);
  });

  it('reinstating a missing user gives 404', () => {
    return asAdmin('post', '/admin/users/u_999/reinstate').expect(404);
  });
});
