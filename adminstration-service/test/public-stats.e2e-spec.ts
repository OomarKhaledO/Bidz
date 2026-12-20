import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthModule } from './../src/auth/auth.module';
import { ClientsModule } from './../src/clients/clients.module';
import { ListingsClient } from './../src/clients/listings.client';
import { PublicStatsController } from './../src/public-stats/public-stats.controller';
import { PublicStatsService } from './../src/public-stats/public-stats.service';

process.env.JWT_SECRET = 'test-secret';
process.env.FAKE_ACCOUNTS = 'true';
process.env.FAKE_LISTINGS = 'true';
process.env.FAKE_DEALS = 'true';

describe('Public stats (e2e)', () => {
  let app: INestApplication<App>;
  let listingsClient: ListingsClient;
  let jwtService: JwtService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), AuthModule, ClientsModule],
      controllers: [PublicStatsController],
      providers: [PublicStatsService],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    listingsClient = moduleFixture.get(ListingsClient);
    jwtService = moduleFixture.get(JwtService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('anybody can read it, without a token', async () => {
    const response = await request(app.getHttpServer()).get('/public/stats').expect(200);
    // Four members. The admin is not counted.
    expect(response.body.members).toBe(4);
    expect(response.body.activeListings).toBe(6);
    expect(response.body.completedDeals).toBe(2);
    expect(typeof response.body.updatedAt).toBe('string');
  });

  it('shows only totals', async () => {
    const response = await request(app.getHttpServer()).get('/public/stats').expect(200);
    const keys = Object.keys(response.body).sort();
    expect(keys).toEqual(['activeListings', 'completedDeals', 'members', 'updatedAt']);
  });

  it('keeps the answer, so the other services are asked only once', async () => {
    let calls = 0;
    const original = listingsClient.getAllListings.bind(listingsClient);
    listingsClient.getAllListings = async (token: string) => {
      calls = calls + 1;
      return original(token);
    };

    await request(app.getHttpServer()).get('/public/stats').expect(200);
    await request(app.getHttpServer()).get('/public/stats').expect(200);
    await request(app.getHttpServer()).get('/public/stats').expect(200);

    expect(calls).toBe(1);
  });

  it('asks the other services with a short admin token of its own', async () => {
    let seenToken = '';
    const original = listingsClient.getAllListings.bind(listingsClient);
    listingsClient.getAllListings = async (token: string) => {
      seenToken = token;
      return original(token);
    };

    await request(app.getHttpServer()).get('/public/stats').expect(200);

    const data: any = await jwtService.verifyAsync(seenToken);
    expect(data.role).toBe('admin');
    expect(data.sub).toBe('administration-service');
    // It lives for one minute at most.
    expect(data.exp - data.iat).toBeLessThanOrEqual(60);
  });
});
