import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthModule } from './../src/auth/auth.module';
import { ClientsModule } from './../src/clients/clients.module';
import { Report } from './../src/reports/report.schema';
import { ReportsController } from './../src/reports/reports.controller';
import { ReportsService } from './../src/reports/reports.service';
import { FakeReportModel } from './fake-report-model';

// Settings for the tests. The fake Listing service has l_1 to l_6.
process.env.JWT_SECRET = 'test-secret';
process.env.FAKE_LISTINGS = 'true';

describe('Reports (e2e)', () => {
  let app: INestApplication<App>;
  let memberToken: string;
  let otherMemberToken: string;
  let adminToken: string;

  beforeEach(async () => {
    // The reports module, but with the fake database in place of MongoDB.
    @Module({
      imports: [AuthModule, ClientsModule],
      controllers: [ReportsController],
      providers: [
        ReportsService,
        { provide: getModelToken(Report.name), useValue: new FakeReportModel() },
      ],
    })
    class TestReportsModule {}

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), TestReportsModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    const jwtService = moduleFixture.get(JwtService);
    memberToken = await jwtService.signAsync({ sub: 'u_nadia', role: 'member' });
    otherMemberToken = await jwtService.signAsync({ sub: 'u_tariq', role: 'member' });
    adminToken = await jwtService.signAsync({ sub: 'u_admin', role: 'admin' });
  });

  afterEach(async () => {
    await app.close();
  });

  function sendReport(token: string, listingId: string, reason: string) {
    return request(app.getHttpServer())
      .post('/reports')
      .set('Authorization', 'Bearer ' + token)
      .send({ listingId: listingId, reason: reason });
  }

  it('a member can report a listing', async () => {
    const response = await sendReport(memberToken, 'l_5', 'Photo does not look real.').expect(201);
    expect(response.body.listingId).toBe('l_5');
    expect(response.body.reporterId).toBe('u_nadia');
    expect(response.body.reason).toBe('Photo does not look real.');
    expect(response.body.status).toBe('open');
  });

  it('reporting without a token gives 401', () => {
    return request(app.getHttpServer())
      .post('/reports')
      .send({ listingId: 'l_5', reason: 'Bad' })
      .expect(401);
  });

  it('reporting a missing listing gives 404', () => {
    return sendReport(memberToken, 'l_999', 'Bad').expect(404);
  });

  it('a missing reason gives 400', () => {
    return sendReport(memberToken, 'l_5', '   ').expect(400);
  });

  it('a missing listingId gives 400', () => {
    return request(app.getHttpServer())
      .post('/reports')
      .set('Authorization', 'Bearer ' + memberToken)
      .send({ reason: 'Bad' })
      .expect(400);
  });

  it('a missing reason gives the readable message', async () => {
    const response = await sendReport(memberToken, 'l_5', '   ').expect(400);
    // The pipe gives the messages as a list, and the frontend joins them.
    expect(response.body.message).toEqual(['Write a reason for the report.']);
  });

  it('a missing listingId gives the readable message', async () => {
    const response = await request(app.getHttpServer())
      .post('/reports')
      .set('Authorization', 'Bearer ' + memberToken)
      .send({ reason: 'Bad' })
      .expect(400);
    expect(response.body.message).toEqual(['listingId is required.']);
  });

  it('a number instead of a text gives 400', () => {
    return request(app.getHttpServer())
      .post('/reports')
      .set('Authorization', 'Bearer ' + memberToken)
      .send({ listingId: 5, reason: 'Bad' })
      .expect(400);
  });

  it('spaces around the texts are removed', async () => {
    const response = await sendReport(memberToken, '  l_5  ', '  Looks fake.  ').expect(201);
    expect(response.body.listingId).toBe('l_5');
    expect(response.body.reason).toBe('Looks fake.');
  });

  it('extra fields in the body are ignored', async () => {
    const response = await request(app.getHttpServer())
      .post('/reports')
      .set('Authorization', 'Bearer ' + memberToken)
      .send({ listingId: 'l_5', reason: 'Looks fake.', status: 'actioned', reporterId: 'u_admin' })
      .expect(201);
    // The member cannot choose the status or the reporter.
    expect(response.body.status).toBe('open');
    expect(response.body.reporterId).toBe('u_nadia');
  });

  it('the same member cannot report the same listing twice', async () => {
    await sendReport(memberToken, 'l_5', 'First').expect(201);
    const response = await sendReport(memberToken, 'l_5', 'Second').expect(409);
    expect(response.body.message).toBe('You already reported this listing.');
  });

  it('a different member can report the same listing', async () => {
    await sendReport(memberToken, 'l_5', 'First').expect(201);
    await sendReport(otherMemberToken, 'l_5', 'Me too').expect(201);
  });

  it('a member cannot see the admin reports (403)', () => {
    return request(app.getHttpServer())
      .get('/admin/reports')
      .set('Authorization', 'Bearer ' + memberToken)
      .expect(403);
  });

  it('the admin sees open reports, newest first', async () => {
    await sendReport(memberToken, 'l_5', 'First').expect(201);
    await sendReport(otherMemberToken, 'l_3', 'Second').expect(201);

    const response = await request(app.getHttpServer())
      .get('/admin/reports')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);

    expect(response.body.length).toBe(2);
    expect(response.body[0].reason).toBe('Second');
    expect(response.body[1].reason).toBe('First');
  });

  it('the admin can dismiss a report, and it leaves the open list', async () => {
    const created = await sendReport(memberToken, 'l_5', 'First').expect(201);
    const reportId = created.body._id;

    const dismissed = await request(app.getHttpServer())
      .post('/admin/reports/' + reportId + '/dismiss')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);
    expect(dismissed.body.status).toBe('dismissed');

    const list = await request(app.getHttpServer())
      .get('/admin/reports')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);
    expect(list.body.length).toBe(0);
  });

  it('a dismissed report cannot be dismissed again (409)', async () => {
    const created = await sendReport(memberToken, 'l_5', 'First').expect(201);
    const url = '/admin/reports/' + created.body._id + '/dismiss';

    await request(app.getHttpServer()).post(url).set('Authorization', 'Bearer ' + adminToken).expect(200);
    await request(app.getHttpServer()).post(url).set('Authorization', 'Bearer ' + adminToken).expect(409);
  });

  it('after a dismiss, the same member can report that listing again', async () => {
    const created = await sendReport(memberToken, 'l_5', 'First').expect(201);
    await request(app.getHttpServer())
      .post('/admin/reports/' + created.body._id + '/dismiss')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);

    await sendReport(memberToken, 'l_5', 'Again').expect(201);
  });

  it('dismissing an unknown or invalid id gives 404', async () => {
    await request(app.getHttpServer())
      .post('/admin/reports/000000000000000000000999/dismiss')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(404);

    await request(app.getHttpServer())
      .post('/admin/reports/abc/dismiss')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(404);
  });

  it('a member cannot dismiss a report (403)', async () => {
    const created = await sendReport(memberToken, 'l_5', 'First').expect(201);
    await request(app.getHttpServer())
      .post('/admin/reports/' + created.body._id + '/dismiss')
      .set('Authorization', 'Bearer ' + memberToken)
      .expect(403);
  });
});
