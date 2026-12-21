import { randomBytes } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { createUser, startApp } from './helpers';

// View Conversations and Send Messages (CONTRACT.md section 10), over HTTP and WebSockets.
describe('Chatting service (e2e)', () => {
  let app: INestApplication;
  let url: string;
  const sockets: Socket[] = [];
  const offersService = createUser('service');
  const seller = createUser();
  const buyer = createUser();
  const stranger = createUser();

  const post = (path: string, auth: string, body: object) =>
    request(app.getHttpServer()).post(path).set('Authorization', auth).send(body);
  const get = (path: string, auth: string) => request(app.getHttpServer()).get(path).set('Authorization', auth);
  // What the Offers service sends when the seller accepts an offer.
  const open = (offerId = randomBytes(12).toString('hex'), listingId = randomBytes(12).toString('hex')) =>
    post('/conversations/internal', offersService.auth, { offerId, listingId, buyerId: buyer.id, sellerId: seller.id });
  const connect = async (token: string) => {
    const socket = io(url, { auth: { token }, transports: ['websocket'], reconnection: false });
    sockets.push(socket);
    await new Promise<void>((done, fail) => {
      socket.on('connect', () => done());
      socket.on('connect_error', fail);
    });
    return socket;
  };
  const nextMessage = (socket: Socket) => new Promise((done) => socket.once('message:new', done));

  beforeEach(async () => {
    ({ app, url } = await startApp());
  });

  afterEach(async () => {
    sockets.splice(0).forEach((socket) => socket.disconnect());
    await app.get<Connection>(getConnectionToken()).dropDatabase();
    await app.close();
  });

  it('opens one conversation per accepted offer, even when asked twice at once', async () => {
    const offerId = randomBytes(12).toString('hex');
    const [first, second] = await Promise.all([open(offerId, 'l_1'), open(offerId, 'l_1')]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.body.id).toBe(first.body.id);
    expect(first.body).toMatchObject({ offerId, listingId: 'l_1', buyerId: buyer.id, sellerId: seller.id });
  });

  it('lets only services open a conversation', async () => {
    await open().expect(200);
    await post('/conversations/internal', buyer.auth, { offerId: 'o', listingId: 'l', buyerId: buyer.id, sellerId: seller.id }).expect(403);
    const anonymous = await request(app.getHttpServer()).get('/conversations').expect(401);
    expect(anonymous.body.message).toBe('Sign in first.');
  });

  it('finds the conversation from the link /chatting?offerId=...&listingId=...', async () => {
    const { body: chat } = await open('o_1', 'l_1');
    await open('o_2', 'l_2');
    const found = (await get('/conversations?offerId=o_1&listingId=l_1', seller.auth).expect(200)).body;
    expect(found.map((item: { id: string }) => item.id)).toEqual([chat.id]);
    expect((await get('/conversations', buyer.auth)).body).toHaveLength(2);
    expect((await get('/conversations', stranger.auth)).body).toHaveLength(0);
  });

  it('lets both sides send and read messages, oldest first, and keeps strangers out', async () => {
    const { body: chat } = await open();
    const path = `/conversations/${chat.id}/messages`;
    const { body: sent } = await post(path, buyer.auth, { text: 'Is it available?' }).expect(201);
    expect(Object.keys(sent).sort()).toEqual(['conversationId', 'createdAt', 'id', 'senderId', 'text']);
    await post(path, seller.auth, { text: 'Yes' }).expect(201);
    const empty = await post(path, buyer.auth, { text: '' }).expect(400);
    expect(empty.body.message).toEqual(['Write a message first.']);

    for (const { auth } of [buyer, seller]) {
      expect((await get(path, auth).expect(200)).body).toMatchObject([
        { text: 'Is it available?', senderId: buyer.id },
        { text: 'Yes', senderId: seller.id },
      ]);
    }
    await get(path, stranger.auth).expect(403);
    await post(path, stranger.auth, { text: 'hi' }).expect(403);
    await get('/conversations/not-an-id/messages', buyer.auth).expect(404);
    expect((await get(`/conversations/${chat.id}`, seller.auth)).body.lastMessage).toBe('Yes');
  });

  it('pushes each new message live to both sides', async () => {
    const { body: chat } = await open();
    const sellerSocket = await connect(seller.token);
    const buyerSocket = await connect(buyer.token);

    // Sent over HTTP: arrives on the seller's open socket.
    const toSeller = nextMessage(sellerSocket);
    await post(`/conversations/${chat.id}/messages`, buyer.auth, { text: 'Hi!' }).expect(201);
    expect(await toSeller).toMatchObject({ text: 'Hi!', senderId: buyer.id, conversationId: chat.id });

    // Sent over the socket: saved, and pushed to the buyer.
    const toBuyer = nextMessage(buyerSocket);
    const ack = await sellerSocket.timeout(2000).emitWithAck('message:send', { conversationId: chat.id, text: 'Hello' });
    expect(ack).toEqual({ ok: true });
    expect(await toBuyer).toMatchObject({ text: 'Hello', senderId: seller.id });
    expect((await get(`/conversations/${chat.id}/messages`, buyer.auth)).body).toHaveLength(2);
  });

  it('refuses socket messages from strangers and empty text, and sockets without a valid token', async () => {
    const { body: chat } = await open();
    const strangerSocket = await connect(stranger.token);
    expect(await strangerSocket.timeout(2000).emitWithAck('message:send', { conversationId: chat.id, text: 'hi' })).toMatchObject({ ok: false });
    expect(await strangerSocket.timeout(2000).emitWithAck('message:send', { conversationId: chat.id, text: ' ' })).toEqual({
      ok: false,
      message: 'Write a message first.',
    });
    expect((await get(`/conversations/${chat.id}/messages`, buyer.auth)).body).toHaveLength(0);

    const bad = io(url, { auth: { token: 'bad' }, transports: ['websocket'], reconnection: false });
    sockets.push(bad);
    await new Promise<void>((done) => bad.on('disconnect', () => done()));
    expect(bad.connected).toBe(false);
  });
});
