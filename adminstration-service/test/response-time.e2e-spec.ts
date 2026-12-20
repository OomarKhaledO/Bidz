import { Test, TestingModule } from '@nestjs/testing';
import { Controller, Get, INestApplication, NotFoundException } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import request from 'supertest';
import { App } from 'supertest/types';
import { ResponseTimeInterceptor } from './../src/common/response-time.interceptor';

// A small controller only for this test.
@Controller()
class PingController {
  @Get('ping')
  ping() {
    return { ok: true };
  }

  @Get('missing')
  missing() {
    throw new NotFoundException('Nothing here.');
  }
}

describe('ResponseTimeInterceptor (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [PingController],
      providers: [{ provide: APP_INTERCEPTOR, useClass: ResponseTimeInterceptor }],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('adds the X-Response-Time header to a good answer', async () => {
    const response = await request(app.getHttpServer()).get('/ping').expect(200);
    expect(response.headers['x-response-time']).toMatch(/^\d+ms$/);
  });

  it('adds the header to an error answer too', async () => {
    const response = await request(app.getHttpServer()).get('/missing').expect(404);
    expect(response.headers['x-response-time']).toMatch(/^\d+ms$/);
  });
});
