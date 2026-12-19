# Administration service

NestJS service for the Bidz admin features. It runs on port 3007 and uses its own MongoDB.
The spec is section 9 of `CONTRACT.md` in the repo.

It stores only one thing itself: the reports members send about listings.
Everything else (members, listings, offers, deals) belongs to other services. Administration asks them over HTTP.

## Routes

| Route | Who | What it does |
| --- | --- | --- |
| `GET /` | anyone | Status page |
| `POST /reports` `{ listingId, reason }` | any signed-in member | Reports a listing. 400 bad input, 404 unknown listing, 409 you already have an open report on it. |
| `GET /admin/reports` | admin | Open reports, newest first |
| `POST /admin/reports/:id/dismiss` | admin | Closes a report as dismissed. 404 unknown, 409 already closed. |
| `GET /admin/listings` | admin | Every listing, including removed and sold |
| `POST /admin/listings/:id/remove` | admin | Sets the listing to removed, closes its open reports as actioned, notifies the seller. 404 unknown, 409 already removed. |
| `POST /admin/listings/:id/restore` | admin | Sets the listing back to active. 404 unknown, 409 not removed. |
| `GET /admin/users` | admin | Every member |
| `POST /admin/users/:id/suspend` | admin | Suspends a member. 400 for an admin, 404 unknown, 409 already suspended. |
| `POST /admin/users/:id/reinstate` | admin | Lets a member sign in again. 404 unknown, 409 not suspended. |
| `GET /admin/stats` | admin | Counts of users, listings, offers, deals and open reports |

A missing or wrong token gives 401. A token without `role = admin` on an `/admin/...` route gives 403.
If another service is down, the answer is 503 with a readable message.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env`. Set `JWT_SECRET` to the same secret the Account service uses.
3. Start MongoDB (the default address is `mongodb://localhost:27017/bidz-administration`).
4. `npm run start:dev`

## Fake or real services

The other services may not be ready yet, so each one has a fake version with built-in data (the same data as the frontend mock) and a real version that calls HTTP.
One flag per service in `.env` picks which one runs:

```
FAKE_ACCOUNTS=true
FAKE_LISTINGS=true
FAKE_OFFERS=true
FAKE_DEALS=true
FAKE_NOTIFICATIONS=true
```

When a teammate's service is ready, set its flag to `false`, check its `..._SERVICE_URL`, and restart. Nothing else changes.
The fake data lives in memory and resets when Administration restarts.

The calls Administration makes to the other services are listed in `WHAT-ADMIN-NEEDS-FROM-OTHER-SERVICES.md`.
Each service owner has to add the calls listed for their service.

## Code layout

```
src/auth/            JwtAuthGuard (checks the token) and AdminGuard (needs role = admin)
src/clients/         One client per other service: an abstract class, a fake and a real version
src/reports/         Reports: schema, service, controller
src/admin-listings/  Manage Listings
src/admin-users/     Manage User Accounts
src/stats/           View Statistics
test/                End-to-end tests with fake services and a fake report database
```

## Tests

`npm test` runs the tests. They need Node 24.9 or newer.
The tests use the fake services and a fake in-memory report database, so they do not need MongoDB.
