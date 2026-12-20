# Balance service

Port **3004**. Its own MongoDB database (`bidz_balance`). Written to `frontend/CONTRACT.md` section 6.

Features: **Add Balance** and **View Balance** (with history).

## Run

```bash
cp .env.example .env      # then fill JWT_SECRET and SERVICE_KEY
npm install
npm run start:dev         # needs MongoDB at MONGODB_URI
npm test                  # unit tests
npm run test:e2e          # needs MongoDB, set TEST_MONGODB_URI (default mongodb://127.0.0.1:27099/balance_test)
```

`JWT_SECRET` must be the same secret the Account service signs with. The token needs `sub` (user id) and `role`.

## Endpoints used by the frontend (member token)

| Method | Path | Purpose | Answer |
|---|---|---|---|
| GET | `/balance/me` | View balance | `{ "credits": 18 }` |
| GET | `/balance/ledger` | View history, newest first | `[{ id, type, delta, label, createdAt }]` |
| POST | `/balance/top-up` `{ "amount": 5 \| 10 \| 25 }` | Add balance (simulated pack, no real payment) | `{ "credits": 28 }` |
| GET | `/balance/stream?token=<jwt>` | Live balance (Server-Sent Events) | event stream, `data: {"credits":28}` |

Errors always have a readable `message`: 401 (not signed in), 400 (wrong pack).

## Calls for other services (header `x-service-key: <SERVICE_KEY>`)

A member token is **not** accepted here, otherwise a member could give himself credits.

| Who | Call | Body | Effect |
|---|---|---|---|
| Account, on sign up | `POST /balance/internal/grant` | `{ userId, amount: 10, label }` | +10 |
| Offers, on place offer | `POST /balance/internal/spend` | `{ userId, amount: 1, label, reference: offerId }` | -1, **402** if the member has too few |
| Offers, on decline or withdraw | `POST /balance/internal/refund` | `{ userId, amount: 1, label, reference: offerId }` | +1 |
| Deal, when completed | `POST /balance/internal/earn` | `{ userId, amount: 2, label, reference: dealId }` | +2 for each side (call twice) |

All answer `{ "credits": <new balance> }`. `reference` is optional. With it, the same call sent twice (same type, user and reference) is applied once, so a retry cannot refund twice.
Credits never go below 0: the spend is one atomic database update that only works if the balance is enough.

## Database

- `wallets`: `userId` (unique), `credits` (integer, min 0), timestamps.
- `ledgerentries`: `userId`, `type` (`grant` / `spend` / `refund` / `earn`), `delta`, `label`, `reference?`, `createdAt`. Unique index on `userId + type + reference` when a reference exists.

## NestJS building blocks (where each one is)

| Block | File |
|---|---|
| Module | `src/app.module.ts`, `src/balance/balance.module.ts`, `src/auth/auth.module.ts` |
| Controller | `src/balance/balance.controller.ts` |
| Service | `src/balance/balance.service.ts` |
| DTO | `src/balance/balance.dto.ts` |
| Pipe | global `ValidationPipe` in `src/main.ts` (checks the DTOs) |
| Interceptor | `src/common/logging.interceptor.ts` |
| Guards | `src/auth/jwt-auth.guard.ts` (member token), `src/auth/service-key.guard.ts` (other services) |

## Real-time feature: Server-Sent Events

`GET /balance/stream`: the page opens it once, gets the current balance, then a new message every time the balance changes (top-up, offer, refund, deal bonus). Browsers cannot add a header to `EventSource`, so this one route also accepts `?token=`.
