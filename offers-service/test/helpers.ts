import { createHmac, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

const secret = 'test-only-secret-of-at-least-32-bytes';
process.env.DATABASE_PATH = ':memory:';
process.env.JWT_SECRET = secret;

/** A signed-in user, with a token signed the way account-service does it. */
export function createUser() {
  const id = randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const body = [
    encode({ alg: 'HS256', typ: 'JWT' }),
    encode({
      sub: id,
      iss: 'account-service',
      aud: 'e-market',
      iat: now,
      exp: now + 60,
    }),
  ].join('.');
  const signature = createHmac('sha256', secret)
    .update(body)
    .digest('base64url');
  return { id, auth: `Bearer ${body}.${signature}` };
}

/** A stand-in for listing-service that serves the listings it is given. */
export async function startListingService() {
  const listings = new Map<string, { sellerId: string; status: string }>();
  const server = createServer((req, res) => {
    const id = req.url!.split('/').pop()!;
    const listing = listings.get(id);
    res.writeHead(listing ? 200 : 404, { 'content-type': 'application/json' });
    res.end(JSON.stringify(listing ? { id, ...listing } : {}));
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as AddressInfo;
  process.env.LISTING_SERVICE_URL = `http://127.0.0.1:${port}`;

  return {
    add(sellerId: string) {
      const id = randomUUID();
      listings.set(id, { sellerId, status: 'active' });
      return id;
    },
    markSold(id: string) {
      listings.get(id)!.status = 'sold';
    },
    close() {
      server.closeAllConnections();
      server.close();
    },
  };
}
