import { MongoMemoryServer } from 'mongodb-memory-server-core';

// Tests run on a throwaway local MongoDB. Setting the address here wins over
// .env, so they can never reach a real database.
export default async function () {
  const server = await MongoMemoryServer.create();
  Object.assign(globalThis, { mongoServer: server });
  process.env.MONGODB_URI = server.getUri('bidz-test');
  process.env.JWT_SECRET = 'test-only-secret-of-at-least-32-bytes';
  process.env.BALANCE_SERVICE_URL = '';
}
