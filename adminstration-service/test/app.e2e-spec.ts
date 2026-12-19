import { Test, TestingModule } from '@nestjs/testing';
import { Controller, Get, INestApplication, Module, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './../src/app.controller';
import { AdminGuard } from './../src/auth/admin.guard';
import { AuthModule } from './../src/auth/auth.module';
import { JwtAuthGuard } from './../src/auth/jwt-auth.guard';

// A route that only exists in this test, to check the two guards.
@Controller('test-admin')
class TestAdminController {
  @Get()
  @UseGuards(JwtAuthGuard, AdminGuard)
  hello() {
    return { ok: true };
  }
}

// A small module that holds the test route and gets the guards from AuthModule.
@Module({ imports: [AuthModule], controllers: [TestAdminController] })
class TestModule {}

// The secret for signing test tokens. No database is needed for these tests.
process.env.JWT_SECRET = 'test-secret';

describe('Administration service (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), TestModule],
      controllers: [AppController],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    jwtService = moduleFixture.get(JwtService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET / shows the service is running', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect({ service: 'administration', status: 'ok' });
  });

  it('no token gives 401', () => {
    return request(app.getHttpServer()).get('/test-admin').expect(401);
  });

  it('a wrong token gives 401', () => {
    return request(app.getHttpServer())
      .get('/test-admin')
      .set('Authorization', 'Bearer not-a-real-token')
      .expect(401);
  });

  it('a member token gives 403', async () => {
    const token = await jwtService.signAsync({ sub: 'u_1', role: 'member' });
    return request(app.getHttpServer())
      .get('/test-admin')
      .set('Authorization', 'Bearer ' + token)
      .expect(403);
  });

  it('an admin token gives 200', async () => {
    const token = await jwtService.signAsync({ sub: 'u_admin', role: 'admin' });
    return request(app.getHttpServer())
      .get('/test-admin')
      .set('Authorization', 'Bearer ' + token)
      .expect(200)
      .expect({ ok: true });
  });
});
