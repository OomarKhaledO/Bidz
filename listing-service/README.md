# Listing service

Sellers create and manage listings, and anyone can view them. Built with NestJS, with its own SQLite database.

## Run it

```bash
npm install
cp .env.example .env   # then set JWT_SECRET to the same value as in account-service
npm run start:dev
```

It listens on http://localhost:3002. The database file is created on first start. Get a token by signing in through account-service.

## Endpoints

| Endpoint | Body or query | Needs a token |
| --- | --- | --- |
| `POST /listings` | `title`, `description`, `priceCents`, `category`, `condition` (`new` or `used`) | yes |
| `GET /listings` | `?page=1&limit=20`; active listings only | no |
| `GET /listings/mine` | `?page=1&limit=20`; includes sold listings | yes |
| `GET /listings/:id` | | no |
| `PATCH /listings/:id` | any of the fields above, or `status` (`active` or `sold`) | yes, the seller's |
| `DELETE /listings/:id` | | yes, the seller's |

`priceCents` is a whole number: 150000 means 1500.00.

## Tests

```bash
npm test
npm run test:e2e
```
