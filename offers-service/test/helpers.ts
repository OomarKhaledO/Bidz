import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';

const secret = 'test-only-secret-of-at-least-32-characters';
export const webhookSecret = 'test-only-webhook-secret';
process.env.JWT_SECRET = secret;
process.env.WEBHOOK_SECRET = webhookSecret;

/** The app set up like main.ts, on a fresh database of a local MongoDB (never the real one). */
export async function startApp(): Promise<INestApplication> {
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URL ?? 'mongodb://localhost:27017';
  process.env.MONGODB_DB = 'offers-test-' + randomBytes(4).toString('hex');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ rawBody: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, stopAtFirstError: true }));
  await app.init();
  return app;
}

/** A signed-in user, with a token signed the way the Account service does it. */
export function createUser(role = 'member') {
  const id = randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const body = [encode({ alg: 'HS256', typ: 'JWT' }), encode({ sub: id, role, iat: now, exp: now + 600 })].join('.');
  const signature = createHmac('sha256', secret).update(body).digest('base64url');
  return { id, auth: `Bearer ${body}.${signature}` };
}

/** The x-signature the Deal service sends with its webhook. */
export const sign = (body: string) => createHmac('sha256', webhookSecret).update(body).digest('hex');

export interface Call {
  method: string;
  path: string;
  body: any;
  role?: string;
}

/**
 * One stand-in server for the Listing, Balance, Deal, Notification and Chatting
 * services. It records every call so the tests can check them.
 */
export async function startOtherServices() {
  const listings = new Map<string, { sellerId: string; status: string; location: string }>();
  const credits = new Map<string, number>();
  const calls: Call[] = [];
  let dealServiceDown = false;

  const readBody = async (req: IncomingMessage) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    return text ? JSON.parse(text) : null;
  };
  const roleOf = (req: IncomingMessage) => {
    const token = String(req.headers.authorization ?? '').split('.')[1] ?? '';
    return JSON.parse(Buffer.from(token, 'base64url').toString() || '{}').role;
  };

  const server = createServer(async (req, res) => {
    const body = await readBody(req);
    const path = req.url!;
    calls.push({ method: req.method!, path, body, role: roleOf(req) });
    const send = (status: number, data: object = {}) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(data));
    };

    if (req.method === 'GET' && path.startsWith('/listings/')) {
      const id = path.split('/').pop()!;
      const listing = listings.get(id);
      return listing ? send(200, { id, title: 'Leica M3', ...listing }) : send(404, { message: 'Not found' });
    }
    if (path === '/balance/internal/spend') {
      const have = credits.get(body.userId) ?? 0;
      if (have < body.amount) return send(402, { message: 'Not enough credits.' });
      credits.set(body.userId, have - body.amount);
      return send(200, { credits: have - body.amount });
    }
    if (path === '/balance/internal/refund') {
      credits.set(body.userId, (credits.get(body.userId) ?? 0) + body.amount);
      return send(200, { credits: credits.get(body.userId) });
    }
    if (path === '/deals/internal') return dealServiceDown ? send(500) : send(201, { id: 'd_1', ...body });
    if (path === '/notifications' || path === '/conversations/internal' || path.endsWith('/offer-placed')) {
      return send(201, body ?? {});
    }
    send(404, { message: 'Unknown path' });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const name of ['LISTING', 'BALANCE', 'DEAL', 'NOTIFICATION', 'CHATTING']) {
    process.env[name + '_SERVICE_URL'] = url;
  }

  return {
    credits,
    addListing(sellerId: string, location = 'Heliopolis, Cairo') {
      const id = randomBytes(12).toString('hex');
      listings.set(id, { sellerId, status: 'active', location });
      return id;
    },
    setListingStatus(id: string, status: string) {
      listings.get(id)!.status = status;
    },
    setDealServiceDown(down: boolean) {
      dealServiceDown = down;
    },
    callsTo(path: string) {
      return calls.filter((call) => call.path === path);
    },
    close() {
      server.closeAllConnections();
      server.close();
    },
  };
}
