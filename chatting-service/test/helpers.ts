import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';

const secret = 'test-only-secret-of-at-least-32-characters';
process.env.JWT_SECRET = secret;

/** The app set up like main.ts, listening on a free port, with a fresh database of a local MongoDB. */
export async function startApp(): Promise<{ app: INestApplication; url: string }> {
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URL ?? 'mongodb://localhost:27017';
  process.env.MONGODB_DB = 'chatting-test-' + randomBytes(4).toString('hex');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, stopAtFirstError: true }));
  await app.listen(0, '127.0.0.1');
  return { app, url: await app.getUrl() };
}

/** A token signed with the shared secret: a member, or a backend service. */
export function createUser(role = 'member') {
  const id = role === 'service' ? 'service' : randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const body = [encode({ alg: 'HS256', typ: 'JWT' }), encode({ sub: id, role, iat: now, exp: now + 600 })].join('.');
  const token = `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
  return { id, token, auth: `Bearer ${token}` };
}
