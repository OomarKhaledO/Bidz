# Offers service

Buyers place and withdraw offers on listings, and sellers accept or reject them. Built with NestJS, with its own SQLite database.

## Run it

```bash
npm install
cp .env.example .env   # then set JWT_SECRET to the same value as in account-service
npm run start:dev
```

It listens on http://localhost:3003. Placing and accepting offers needs listing-service running too. Get a token by signing in through account-service.

## Endpoints

Every endpoint needs a token.

| Endpoint | Body or query | Who |
| --- | --- | --- |
| `POST /offers` | `listingId`, `amountCents` | any buyer except the listing's seller |
| `GET /offers/sent` | `?page=1&limit=20` | the buyer's own offers |
| `GET /offers/received` | `?page=1&limit=20`, optional `listingId` | offers on the seller's listings |
| `GET /offers/:id` | | the offer's buyer or seller |
| `POST /offers/:id/withdraw` | | the buyer |
| `POST /offers/:id/accept` | | the seller |
| `POST /offers/:id/reject` | | the seller |

`amountCents` is a whole number: 150000 means 1500.00.

## Rules

- An offer is `pending`, then ends as `accepted`, `rejected` or `withdrawn`. Only a pending offer can change.
- A buyer can have one pending offer per listing.
- Accepting an offer rejects the other pending offers on that listing. It doesn't mark the listing as sold; that belongs to the deal step.

## Tests

```bash
npm test
npm run test:e2e
```
