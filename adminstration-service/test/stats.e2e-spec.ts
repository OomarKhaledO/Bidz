import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import request from 'supertest';
import { App } from 'supertest/types';
import { AdminListingsController } from './../src/admin-listings/admin-listings.controller';
import { AdminListingsService } from './../src/admin-listings/admin-listings.service';
import { AdminUsersController } from './../src/admin-users/admin-users.controller';
import { AdminUsersService } from './../src/admin-users/admin-users.service';
import { AuthModule } from './../src/auth/auth.module';
import { ClientsModule } from './../src/clients/clients.module';
import { Report } from './../src/reports/report.schema';
import { ReportsController } from './../src/reports/reports.controller';
import { ReportsService } from './../src/reports/reports.service';
import { StatsController } from './../src/stats/stats.controller';
import { StatsService } from './../src/stats/stats.service';
import { FakeReportModel } from './fake-report-model';

process.env.JWT_SECRET = 'test-secret';
process.env.FAKE_ACCOUNTS = 'true';
process.env.FAKE_LISTINGS = 'true';
process.env.FAKE_OFFERS = 'true';
process.env.FAKE_DEALS = 'true';
process.env.FAKE_NOTIFICATIONS = 'true';

describe('Statistics (e2e)', () => {
  let app: INestApplication<App>;
  let memberToken: string;
  let adminToken: string;

  beforeEach(async () => {
    // Stats, plus the routes that change the numbers.
    @Module({
      imports: [AuthModule, ClientsModule],
      controllers: [
        StatsController,
        ReportsController,
        AdminListingsController,
        AdminUsersController,
      ],
      providers: [
        StatsService,
        ReportsService,
        AdminListingsService,
        AdminUsersService,
        { provide: getModelToken(Report.name), useValue: new FakeReportModel() },
      ],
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
    return request(app.getHttpServer()).get('/admin/stats').expect(401);
  });

  it('a member gets 403', () => {
    return request(app.getHttpServer())
      .get('/admin/stats')
      .set('Authorization', 'Bearer ' + memberToken)
      .expect(403);
  });

  it('gives the numbers of the fake data', async () => {
    const response = await asAdmin('get', '/admin/stats').expect(200);
    expect(response.body).toEqual({
      users: 5,
      suspendedUsers: 0,
      activeListings: 6,
      soldListings: 0,
      removedListings: 0,
      offers: 5,
      pendingOffers: 2,
      deals: 3,
      completedDeals: 2,
      openReports: 0,
    });
  });

  it('the numbers follow the changes the admin makes', async () => {
    // One report, then remove that listing and suspend one member.
    await request(app.getHttpServer())
      .post('/reports')
      .set('Authorization', 'Bearer ' + memberToken)
      .send({ listingId: 'l_5', reason: 'Looks fake.' })
      .expect(201);

    let response = await asAdmin('get', '/admin/stats').expect(200);
    expect(response.body.openReports).toBe(1);

    await asAdmin('post', '/admin/listings/l_5/remove').expect(200);
    await asAdmin('post', '/admin/users/u_tariq/suspend').expect(200);

    response = await asAdmin('get', '/admin/stats').expect(200);
    expect(response.body.openReports).toBe(0);
    expect(response.body.removedListings).toBe(1);
    expect(response.body.activeListings).toBe(5);
    expect(response.body.suspendedUsers).toBe(1);

    await asAdmin('post', '/admin/listings/l_5/restore').expect(200);
    response = await asAdmin('get', '/admin/stats').expect(200);
    expect(response.body.removedListings).toBe(0);
    expect(response.body.activeListings).toBe(6);
  });
});
