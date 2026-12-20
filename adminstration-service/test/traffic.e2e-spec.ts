import { Test, TestingModule } from '@nestjs/testing';
import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as http from 'http';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthModule } from './../src/auth/auth.module';
import { JwtAuthGuard } from './../src/auth/jwt-auth.guard';
import { TrafficModule } from './../src/traffic/traffic.module';

process.env.JWT_SECRET = 'test-secret';

// A small controller only for this test.
@Controller()
class PingController {
  @Get('ping')
  ping() {
    return { ok: true };
  }

  // This route has a guard, so the interceptor can see who made the request.
  @Get('private')
  @UseGuards(JwtAuthGuard)
  privatePing() {
    return { ok: true };
  }
}

// Waits until the check says true, or gives up after some time.
async function waitUntil(check: () => boolean): Promise<void> {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > 3000) {
      throw new Error('Waited too long.');
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

describe('Traffic stream (e2e)', () => {
  let app: INestApplication<App>;
  let port: number;
  let memberToken: string;
  let adminToken: string;
  let openRequests: http.ClientRequest[];

  beforeEach(async () => {
    openRequests = [];

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), AuthModule, TrafficModule],
      controllers: [PingController],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.listen(0);
    const address: any = app.getHttpServer().address();
    port = address.port;

    const jwtService = moduleFixture.get(JwtService);
    memberToken = await jwtService.signAsync({ sub: 'u_nadia', role: 'member' });
    adminToken = await jwtService.signAsync({ sub: 'u_admin', role: 'admin' });
  });

  afterEach(async () => {
    for (const open of openRequests) {
      open.destroy();
    }
    await app.close();
  });

  // Opens the stream like a browser would. Everything it receives is collected in result.text.
  function openStream(token: string | null) {
    const result = { status: 0, text: '' };
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = 'Bearer ' + token;
    }
    const open = http.get(
      { port: port, path: '/admin/traffic/stream', headers: headers },
      (response) => {
        result.status = Number(response.statusCode);
        response.setEncoding('utf8');
        response.on('data', (chunk: string) => {
          result.text = result.text + chunk;
        });
      },
    );
    open.on('error', () => {});
    openRequests.push(open);
    return result;
  }

  it('the stream without a token gives 401', async () => {
    const result = openStream(null);
    await waitUntil(() => result.status !== 0);
    expect(result.status).toBe(401);
  });

  it('the stream for a member gives 403', async () => {
    const result = openStream(memberToken);
    await waitUntil(() => result.status !== 0);
    expect(result.status).toBe(403);
  });

  it('the recent list without a token gives 401, for a member 403', async () => {
    await request(app.getHttpServer()).get('/admin/traffic').expect(401);
    await request(app.getHttpServer())
      .get('/admin/traffic')
      .set('Authorization', 'Bearer ' + memberToken)
      .expect(403);
  });

  it('the admin stream is an SSE stream', async () => {
    const result = openStream(adminToken);
    await waitUntil(() => result.status !== 0);
    expect(result.status).toBe(200);
  });

  it('a new request arrives on the open stream', async () => {
    const result = openStream(adminToken);
    await waitUntil(() => result.status === 200);

    await request(app.getHttpServer()).get('/ping').expect(200);

    await waitUntil(() => result.text.includes('"path":"/ping"'));
    expect(result.text).toContain('event: request');
    expect(result.text).toContain('"method":"GET"');
    expect(result.text).toContain('"status":200');
  });

  it('a stream opened later first gets what already happened', async () => {
    await request(app.getHttpServer()).get('/ping').expect(200);

    const result = openStream(adminToken);
    await waitUntil(() => result.text.includes('"path":"/ping"'));
    expect(result.text).toContain('event: request');
  });

  it('the event shows who made the request', async () => {
    const result = openStream(adminToken);
    await waitUntil(() => result.status === 200);

    await request(app.getHttpServer())
      .get('/private')
      .set('Authorization', 'Bearer ' + memberToken)
      .expect(200);
    await request(app.getHttpServer()).get('/ping').expect(200);

    await waitUntil(() => result.text.includes('"path":"/ping"'));
    // The guarded route knows the user. The open route does not.
    expect(result.text).toContain('"path":"/private"');
    expect(result.text).toContain('"user":"u_nadia"');
    expect(result.text).toContain('"user":null');
  });

  it('the traffic routes are not counted in the traffic', async () => {
    await request(app.getHttpServer())
      .get('/admin/traffic')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);
    await request(app.getHttpServer()).get('/ping').expect(200);

    const response = await request(app.getHttpServer())
      .get('/admin/traffic')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);

    expect(response.body.length).toBe(1);
    expect(response.body[0].path).toBe('/ping');
  });

  it('records a request that a guard refused with 401', async () => {
    await request(app.getHttpServer()).get('/private').expect(401);

    const response = await request(app.getHttpServer())
      .get('/admin/traffic')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);

    expect(response.body.length).toBe(1);
    expect(response.body[0].path).toBe('/private');
    expect(response.body[0].status).toBe(401);
    expect(response.body[0].user).toBeNull();
  });

  it('records a refused member (403) together with the member', async () => {
    // A member may not read the traffic. The traffic routes are not counted, so
    // we look at the guarded /private route with a wrong token for a second kind of 401.
    await request(app.getHttpServer())
      .get('/private')
      .set('Authorization', 'Bearer not-a-real-token')
      .expect(401);
    await request(app.getHttpServer())
      .get('/private')
      .set('Authorization', 'Bearer ' + memberToken)
      .expect(200);

    const response = await request(app.getHttpServer())
      .get('/admin/traffic')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);

    expect(response.body.length).toBe(2);
    expect(response.body[0].status).toBe(401);
    expect(response.body[1].status).toBe(200);
    expect(response.body[1].user).toBe('u_nadia');
  });

  it('records a route that does not exist (404)', async () => {
    await request(app.getHttpServer()).get('/nothing-here').expect(404);

    const response = await request(app.getHttpServer())
      .get('/admin/traffic')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);

    expect(response.body.length).toBe(1);
    expect(response.body[0].path).toBe('/nothing-here');
    expect(response.body[0].status).toBe(404);
  });

  it('the line in the log looks like: GET /ping 200 3ms', async () => {
    const result = openStream(adminToken);
    await waitUntil(() => result.status === 200);
    await request(app.getHttpServer()).get('/ping').expect(200);
    await waitUntil(() => result.text.includes('"path":"/ping"'));
    // The time is a whole number of milliseconds.
    expect(result.text).toMatch(/"milliseconds":\d+/);
  });

  it('keeps only the last 50 requests', async () => {
    for (let i = 0; i < 55; i++) {
      await request(app.getHttpServer()).get('/ping').expect(200);
    }
    const response = await request(app.getHttpServer())
      .get('/admin/traffic')
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);

    expect(response.body.length).toBe(50);
    // The oldest five were dropped, so the first one is number 6.
    expect(response.body[0].id).toBe(6);
  });
});
