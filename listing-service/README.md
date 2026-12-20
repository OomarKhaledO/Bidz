# Listing service

Creating, managing and browsing listings, as described in section 4 of `frontend/CONTRACT.md`. Built with NestJS and MongoDB. Runs on port 3002.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` to your connection string, ending in this service's own database name: `...mongodb.net/bidz-listing`.
4. Set `JWT_SECRET` to the same value as in account-service.
5. `npm run start:dev`

Never commit `.env`. When deploying, set the same names as environment variables, and set `FRONTEND_URL` to the frontend's real address.

## Endpoints

| Endpoint | Who | What it does |
| --- | --- | --- |
| `GET /listings?q&category&condition&location&maxPriceCents&sort` | anyone | Active listings as `{ items, total }` |
| `GET /listings/:id` | anyone | One listing. A removed one is 404, except for an admin. |
| `GET /listings/mine` | signed in | Your active and sold listings |
| `POST /listings` | signed in | Creates a listing |
| `PATCH /listings/:id` | its seller | Edits it, or marks it sold with `{ "status": "sold" }` |
| `PATCH /listings/:id` `{ status }` | admin | Removes or restores any listing, for Administration |
| `DELETE /listings/:id` | its seller | Sets the status to `removed` |
| `POST /listings/:id/questions` `{ question }` | signed in | Asks a question |
| `PATCH /listings/:id/questions/:questionId` `{ answer }` | its seller | Answers it |
| `GET /listings/all` | admin | Every listing of every status, for Administration |
| `POST /listings/:id/offer-count` | another service | Adds 1 to `offerCount`. Offers calls it when an offer is placed. |

Once a listing is removed, only an admin can bring it back.

"Another service" means a token with `role: service`. The account-service README shows how to make one.

Ids are MongoDB ids (24 characters), not UUIDs. A service that checks listing ids must accept them.

## Tests

```bash
npm test
npm run test:e2e
```

The e2e tests use a throwaway local MongoDB, never the one in `.env`. The first run downloads it once (about 900 MB on Windows).
