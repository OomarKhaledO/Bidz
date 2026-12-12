# Chatting service

Buyers and sellers message each other about a listing. Built with NestJS, with its own SQLite database.

## Run it

```bash
npm install
cp .env.example .env   # then set JWT_SECRET to the same value as in account-service
npm run start:dev
```

It listens on http://localhost:3004. Starting a conversation needs listing-service running too. Get a token by signing in through account-service.

## Endpoints

Every endpoint needs a token, and only the buyer and the seller can see a conversation.

| Endpoint | Body or query | What it does |
| --- | --- | --- |
| `POST /conversations` | `listingId` | A buyer starts a conversation with the listing's seller, or gets the existing one |
| `GET /conversations` | `?page=1&limit=20` | Your conversations, latest activity first |
| `GET /conversations/:id/messages` | `?page=1&limit=20` | Messages, newest first |
| `POST /conversations/:id/messages` | `text` | Sends a message |

New messages aren't pushed to the other person. The client asks for them again to see what's new.

## Tests

```bash
npm test
npm run test:e2e
```
