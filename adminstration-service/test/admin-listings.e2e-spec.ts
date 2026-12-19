import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import request from 'supertest';
import { App } from 'supertest/types';
import { AdminListingsController } from './../src/admin-listings/admin-listings.controller';
import { AdminListingsService } from './../src/admin-listings/admin-listings.service';
import { AuthModule } from './../src/auth/auth.module';
import { ClientsModule } from './../src/clients/clients.module';
import { FakeNotificationsClient } from './../src/clients/fake-notifications.client';
import { NotificationsClient } from './../src/clients/notifications.client';
import { Report } from './../src/reports/report.schema';
import { ReportsController } from './../src/reports/reports.controller';
import { ReportsService } from './../src/reports/reports.service';
import { FakeReportModel } from './fake-report-model';

process.env.JWT_SECRET = 'test-secret';
process.env.FAKE_LISTINGS = 'true';
process.env.FAKE_NOTIFICATIONS = 'true';

describe('Admin listings (e2e)', () => {
  let app: INestApplication<App>;
  let fakeNotifications: FakeNotificationsClient;
  let memberToken: string;
  let adminToken: string;

  beforeEach(async () => {
    @Module({
      imports: [AuthModule, ClientsModule],
      controllers: [ReportsController, AdminListingsController],
      providers: [
        ReportsService,
        AdminListingsService,
        { provide: getModelToken(Report.name), useValue: new FakeReportModel() },
      ],
    })
    class TestModule {}

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), TestModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    fakeNotifications = moduleFixture.get(NotificationsClient) as FakeNotificationsClient;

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

  function sendReport(listingId: string) {
    return request(app.getHttpServer())
      .post('/reports')
      .set('Authorization', 'Bearer ' + memberToken)
      .send({ listingId: listingId, reason: 'Looks fake.' });
  }

  it('without a token gives 401', () => {
    return request(app.getHttpServer()).get('/admin/listings').expect(401);
  });

  it('a member gets 403 on every admin listing route', async () => {
    const auth = 'Bearer ' + memberToken;
    await request(app.getHttpServer()).get('/admin/listings').set('Authorization', auth).expect(403);
    await request(app.getHttpServer())
      .post('/admin/listings/l_1/remove')
      .set('Authorization', auth)
      .expect(403);
    await request(app.getHttpServer())
      .post('/admin/listings/l_1/restore')
      .set('Authorization', auth)
      .expect(403);
  });

  it('the admin gets all six listings', async () => {
    const response = await asAdmin('get', '/admin/listings').expect(200);
    expect(response.body.length).toBe(6);
    expect(response.body[0].id).toBe('l_1');
  });

  it('remove changes the status to removed', async () => {
    const response = await asAdmin('post', '/admin/listings/l_5/remove').expect(200);
    expect(response.body.id).toBe('l_5');
    expect(response.body.status).toBe('removed');

    // The list now shows it as removed, and the other listings stay active.
    const list = await asAdmin('get', '/admin/listings').expect(200);
    const removed = list.body.filter((item: any) => item.status === 'removed');
    expect(removed.length).toBe(1);
    expect(removed[0].id).toBe('l_5');
  });

  it('remove closes the open reports of that listing only', async () => {
    await sendReport('l_5').expect(201);
    await sendReport('l_2').expect(201);

    await asAdmin('post', '/admin/listings/l_5/remove').expect(200);

    const reports = await asAdmin('get', '/admin/reports').expect(200);
    expect(reports.body.length).toBe(1);
    expect(reports.body[0].listingId).toBe('l_2');
  });

  it('remove notifies the seller', async () => {
    await asAdmin('post', '/admin/listings/l_5/remove').expect(200);

    expect(fakeNotifications.sent.length).toBe(1);
    const sent = fakeNotifications.sent[0];
    expect(sent.userId).toBe('u_omar');
    expect(sent.title).toBe('Your listing was removed');
    expect(sent.link).toBe('/listings');
    expect(sent.detail).toContain('Oak Drafting Stool');
  });

  it('removing a missing listing gives 404', () => {
    return asAdmin('post', '/admin/listings/l_999/remove').expect(404);
  });

  it('removing a listing twice gives 409', async () => {
    await asAdmin('post', '/admin/listings/l_5/remove').expect(200);
    await asAdmin('post', '/admin/listings/l_5/remove').expect(409);
    // The seller was told only once.
    expect(fakeNotifications.sent.length).toBe(1);
  });

  it('restore puts the listing back to active', async () => {
    await asAdmin('post', '/admin/listings/l_5/remove').expect(200);
    const response = await asAdmin('post', '/admin/listings/l_5/restore').expect(200);
    expect(response.body.status).toBe('active');
  });

  it('restoring a listing that is not removed gives 409', () => {
    return asAdmin('post', '/admin/listings/l_1/restore').expect(409);
  });

  it('restoring a missing listing gives 404', () => {
    return asAdmin('post', '/admin/listings/l_999/restore').expect(404);
  });

  it('a failed notification does not stop the removal', async () => {
    fakeNotifications.notify = async () => {
      throw new Error('Notification service is down');
    };
    const response = await asAdmin('post', '/admin/listings/l_5/remove').expect(200);
    expect(response.body.status).toBe('removed');
  });
});
