// End-to-end check of the services. Start all of them first, then: node scripts/e2e-services.js
const { io } = require('../frontend/node_modules/socket.io-client');
const H = { account: 'http://localhost:3001', listing: 'http://localhost:3002', offers: 'http://localhost:3003', balance: 'http://localhost:3004', deal: 'http://localhost:3005', notif: 'http://localhost:3006', admin: 'http://localhost:3007', chat: 'http://localhost:3008' };
// With GATEWAY=http://localhost:8080 every call goes through the API gateway instead of straight to each service.
if (process.env.GATEWAY) for (const k of Object.keys(H)) H[k] = process.env.GATEWAY;
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  -> ' + extra)); };
async function call(svc, method, path, token, body) {
  const r = await fetch(H[svc] + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let d = null; try { d = JSON.parse(t) } catch {} return { s: r.status, d };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const n = Math.floor(Math.random() * 1e6);
  const reg = async (name) => (await call('account', 'POST', '/auth/register', null, { name, email: `${name.replace(' ', '')}${n}@bidz.test`, password: 'secret1', location: 'Cairo' })).d.accessToken;
  const sellerT = await reg('Seller One'), buyerT = await reg('Buyer Two');
  const me = async (t) => (await call('account', 'GET', '/users/me', t)).d.id;
  const sellerId = await me(sellerT), buyerId = await me(buyerT);
  await sleep(500);
  let b = await call('balance', 'GET', '/balance/me', buyerT);
  ok('welcome credits = 10 (Account -> Balance)', b.d.credits === 10, JSON.stringify(b));
  ok('balance internal call refused for a member', [403, 404].includes((await call('balance', 'POST', '/balance/internal/grant', buyerT, { userId: buyerId, amount: 99 })).s));
  ok('top-up rejects 7', (await call('balance', 'POST', '/balance/top-up', buyerT, { amount: 7 })).s === 400);
  ok('top-up 5 -> 15', (await call('balance', 'POST', '/balance/top-up', buyerT, { amount: 5 })).d.credits === 15);

  const L = await call('listing', 'POST', '/listings', sellerT, { title: 'E2E Camera', category: 'Cameras & Optics', condition: 'Good', priceCents: 50000, location: 'Maadi', summary: 's', history: 'h', images: [] });
  const lid = L.d.id;
  // offers rules
  ok('offer on own listing -> 400', (await call('offers', 'POST', '/offers', sellerT, { listingId: lid, amountCents: 1000 })).s === 400);
  ok('offer amount 0 -> 400', (await call('offers', 'POST', '/offers', buyerT, { listingId: lid, amountCents: 0 })).s === 400);
  ok('offer on missing listing -> 404', (await call('offers', 'POST', '/offers', buyerT, { listingId: '000000000000000000000000', amountCents: 1000 })).s === 404);
  const O = await call('offers', 'POST', '/offers', buyerT, { listingId: lid, amountCents: 45000 });
  ok('place offer 201 pending w/ defaults', O.s === 201 && O.d.status === 'pending' && O.d.creditCost === 1 && O.d.meetupNote === 'Maadi' && O.d.message.length > 0, JSON.stringify(O));
  const oid = O.d.id;
  const rival = await reg('Rival Buyer');
  const rivalOffer = (await call('offers', 'POST', '/offers', rival, { listingId: lid, amountCents: 30000 })).d.id;
  ok('rival stake taken (10 -> 9)', (await call('balance', 'GET', '/balance/me', rival)).d.credits === 9);
  ok('stake taken (15 -> 14)', (await call('balance', 'GET', '/balance/me', buyerT)).d.credits === 14);
  ok('duplicate pending offer -> 409', (await call('offers', 'POST', '/offers', buyerT, { listingId: lid, amountCents: 40000 })).s === 409);
  ok('listing offerCount = 2 (two buyers)', (await call('listing', 'GET', '/listings/' + lid, sellerT)).d.offerCount === 2);
  ok('seller got notification', ((await call('notif', 'GET', '/notifications', sellerT)).d || []).some((x) => x.link === '/offers?tab=received'));
  ok('received list has offer', (await call('offers', 'GET', '/offers/received', sellerT)).d.some((x) => x.id === oid));
  ok('buyer cannot accept -> 403', (await call('offers', 'POST', `/offers/${oid}/accept`, buyerT)).s === 403);
  // withdraw refunds
  const O2L = (await call('listing', 'POST', '/listings', sellerT, { title: 'E2E Lamp', category: 'Furniture & Objects', condition: 'Good', priceCents: 9000, location: 'Cairo' })).d.id;
  const O2 = (await call('offers', 'POST', '/offers', buyerT, { listingId: O2L, amountCents: 8000 })).d.id;
  ok('withdraw ok + refund (14->14)', (await call('offers', 'POST', `/offers/${O2}/withdraw`, buyerT)).d.status === 'withdrawn' && (await call('balance', 'GET', '/balance/me', buyerT)).d.credits === 14);
  ok('withdraw again -> 409', (await call('offers', 'POST', `/offers/${O2}/withdraw`, buyerT)).s === 409);

  // long polling (notifications) while the accept happens
  const known = (await call('notif', 'GET', '/notifications/unread-count', buyerT)).d.count;
  const t0 = Date.now();
  const polling = call('notif', 'GET', '/notifications/unread-count/wait?known=' + known, buyerT);
  // chat socket for buyer, opened before the accept
  const sock = io(H.chat, { auth: { token: buyerT }, transports: ['websocket'] });
  await new Promise((r) => sock.on('connect', r));
  await sleep(1200);
  const A = await call('offers', 'POST', `/offers/${oid}/accept`, sellerT);
  ok('accept -> accepted', A.s === 200 && A.d.status === 'accepted', JSON.stringify(A));
  const P = await polling;
  ok('LONG POLL returned on change (not after 25s)', P.d.count === known + 1 && Date.now() - t0 < 10000, JSON.stringify(P) + ' ' + (Date.now() - t0) + 'ms');
  ok('buyer notified w/ chatting link', ((await call('notif', 'GET', '/notifications', buyerT)).d || []).some((x) => x.link === `/chatting?offerId=${oid}&listingId=${lid}`));
  const dl = (await call('deal', 'GET', '/deals', buyerT)).d;
  const deal = dl.find((d) => d.offerId === oid);
  ok('deal created (accepted, unconfirmed)', deal && deal.status === 'accepted' && !deal.buyerConfirmed && deal.completedAt === null, JSON.stringify(dl));
  // second accept on same listing
  ok('reject after accepted -> 409', (await call('offers', 'POST', `/offers/${oid}/reject`, sellerT)).s === 409);

  // chat
  const conv = (await call('chat', 'GET', `/conversations?offerId=${oid}&listingId=${lid}`, buyerT)).d;
  ok('conversation opened for the offer', conv.length === 1, JSON.stringify(conv));
  const cid = conv[0].id;
  const gotLive = new Promise((r) => sock.on('message:new', r));
  const ack = await new Promise((r) => sock.emit('message:send', { conversationId: cid, text: 'hello via ws' }, r));
  const live = await Promise.race([gotLive, sleep(3000).then(() => null)]);
  ok('WEBSOCKET message saved + pushed live', ack.ok && live && live.text === 'hello via ws', JSON.stringify({ ack, live }));
  const rest = await call('chat', 'POST', `/conversations/${cid}/messages`, sellerT, { text: 'reply via http' });
  ok('REST message 201', rest.s === 201);
  ok('history has 2 messages in order', (await call('chat', 'GET', `/conversations/${cid}/messages`, buyerT)).d.length === 2);
  const stranger = await reg('Stranger Three');
  ok('stranger cannot read chat -> 403', (await call('chat', 'GET', `/conversations/${cid}/messages`, stranger)).s === 403);
  sock.close();
  const bad = io(H.chat, { auth: { token: 'garbage' }, transports: ['websocket'] });
  const kicked = await Promise.race([new Promise((r) => bad.on('disconnect', () => r(true))), sleep(3000).then(() => false)]);
  ok('socket with bad token is disconnected', kicked); bad.close();

  // deal flow
  ok('stranger cannot confirm -> 403', (await call('deal', 'POST', `/deals/${deal.id}/confirm`, stranger)).s === 403);
  ok('rate before completed -> 409', (await call('deal', 'POST', `/deals/${deal.id}/reviews`, buyerT, { rating: 5 })).s === 409);
  const c1 = await call('deal', 'POST', `/deals/${deal.id}/confirm`, buyerT);
  ok('buyer confirm -> still accepted', c1.d.buyerConfirmed && c1.d.status === 'accepted');
  const c2 = await call('deal', 'POST', `/deals/${deal.id}/confirm`, sellerT);
  ok('both confirmed -> completed + completedAt', c2.d.status === 'completed' && !!c2.d.completedAt, JSON.stringify(c2));
  ok('confirm completed again -> 409', (await call('deal', 'POST', `/deals/${deal.id}/confirm`, buyerT)).s === 409);
  await sleep(800);
  ok('WEBHOOK: offer became completed', (await call('offers', 'GET', '/offers/sent', buyerT)).d.find((x) => x.id === oid).status === 'completed');
  ok('listing is marked SOLD after both confirm', (await call('listing', 'GET', '/listings/' + lid, sellerT)).d.status === 'sold');
  ok('sold listing disappears from browse', !(await call('listing', 'GET', '/listings?q=E2E Camera', buyerT)).d.some((l) => l.id === lid));
  ok('rival pending offer closed + refunded (9 -> 10)', (await call('offers', 'GET', '/offers/sent', rival)).d.find((x) => x.id === rivalOffer).status === 'rejected' && (await call('balance', 'GET', '/balance/me', rival)).d.credits === 10);
  ok('bonus +2 each (buyer 14->16)', (await call('balance', 'GET', '/balance/me', buyerT)).d.credits === 16);
  ok('seller credits 10+2', (await call('balance', 'GET', '/balance/me', sellerT)).d.credits === 12);
  const led = (await call('balance', 'GET', '/balance/ledger', buyerT)).d;
  ok('ledger newest first, has earn', led[0].type === 'earn' && led.some((e) => e.type === 'spend' && e.delta === -1) && led.some((e) => e.type === 'refund'));
  ok('webhook without signature refused', [401, 404].includes((await call('offers', 'POST', '/offers/webhooks/deal-completed', null, { offerId: oid })).s));
  ok('rating 6 -> 400', (await call('deal', 'POST', `/deals/${deal.id}/reviews`, buyerT, { rating: 6 })).s === 400);
  const rv = await call('deal', 'POST', `/deals/${deal.id}/reviews`, buyerT, { rating: 4, comment: '' });
  ok('buyer review -> buyerRated', rv.d.buyerRated === true && rv.d.sellerRated === false, JSON.stringify(rv));
  ok('review twice -> 409', (await call('deal', 'POST', `/deals/${deal.id}/reviews`, buyerT, { rating: 5 })).s === 409);
  const rs = (await call('deal', 'GET', `/reviews?revieweeId=${sellerId}`, buyerT)).d;
  ok('reviews list has default comment', rs.length === 1 && rs[0].comment.length > 0 && rs[0].rating === 4, JSON.stringify(rs));
  const u = (await call('account', 'GET', '/users/me', sellerT)).d;
  ok('Account rating updated (Deal -> Account)', u.rating === 4 && u.reviewCount === 1, JSON.stringify(u));
  ok('rating endpoint refused for a member', [403, 404].includes((await call('account', 'PATCH', `/users/${sellerId}/rating`, buyerT, { rating: 5, reviewCount: 99 })).s));
  // reject + refund path
  const l3 = (await call('listing', 'POST', '/listings', sellerT, { title: 'E2E Chair', category: 'Furniture & Objects', condition: 'Fair', priceCents: 5000, location: 'Giza' })).d.id;
  const o3 = (await call('offers', 'POST', '/offers', buyerT, { listingId: l3, amountCents: 4000 })).d.id;
  ok('decline refunds', (await call('offers', 'POST', `/offers/${o3}/reject`, sellerT)).d.status === 'rejected' && (await call('balance', 'GET', '/balance/me', buyerT)).d.credits === 16);
  ok('buyer notified of decline -> /balance', ((await call('notif', 'GET', '/notifications', buyerT)).d || []).some((x) => x.link === '/balance'));
  // 402
  const poor = await reg('Poor Four');
  await call('balance', 'POST', '/balance/top-up', poor, { amount: 5 });
  let last; for (let i = 0; i < 16; i++) { const lx = (await call('listing', 'POST', '/listings', sellerT, { title: 'x' + i, category: 'Ceramics', condition: 'Good', priceCents: 100, location: 'c' })).d.id; last = await call('offers', 'POST', '/offers', poor, { listingId: lx, amountCents: 100 }); if (last.s === 402) break; }
  ok('out of credits -> 402 with message', last.s === 402 && /credit/i.test(last.d.message), JSON.stringify(last));
  // notifications mark read
  const ns = (await call('notif', 'GET', '/notifications', sellerT)).d;
  ok('unread > 0', (await call('notif', 'GET', '/notifications/unread-count', sellerT)).d.count > 0);
  await call('notif', 'POST', `/notifications/${ns[0].id}/read`, sellerT);
  await call('notif', 'POST', '/notifications/read-all', sellerT);
  ok('read-all -> 0', (await call('notif', 'GET', '/notifications/unread-count', sellerT)).d.count === 0);
  ok('cannot read others notification -> 404', (await call('notif', 'POST', `/notifications/${ns[0].id}/read`, buyerT)).s === 404);
  if (process.env.GATEWAY) {
    ok('GATEWAY: no token -> 401', (await call('listing', 'GET', '/listings')).s === 401);
    ok('GATEWAY: garbage token -> 401', (await call('listing', 'GET', '/listings', 'abc')).s === 401);
    ok('GATEWAY: sign-in is public (reaches Account -> 401 wrong pw)', (await call('account', 'POST', '/auth/login', null, { email: 'no@x.com', password: 'x' })).s === 401);
    ok('GATEWAY: public listings need no token', (await call('listing', 'GET', '/listings/public/active')).s === 200);
    ok('GATEWAY: internal path blocked -> 404', (await call('deal', 'POST', '/deals/internal', sellerT, {})).s === 404);
    ok('GATEWAY: offer-placed blocked -> 404', (await call('listing', 'POST', '/listings/' + lid + '/offer-placed', sellerT)).s === 404);
    ok('GATEWAY: unknown path -> 404', (await call('listing', 'GET', '/nope', sellerT)).s === 404);
    ok('GATEWAY: /health public', (await call('listing', 'GET', '/health')).d.status === 'ok');
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(0);
})().catch((e) => { console.log('CRASH', e); process.exit(1); });
