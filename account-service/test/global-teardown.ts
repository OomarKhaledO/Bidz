import type { MongoMemoryServer } from 'mongodb-memory-server-core';

export default async function () {
  const { mongoServer } = globalThis as unknown as {
    mongoServer: MongoMemoryServer;
  };
  await mongoServer.stop();
}
