# Account service

Sign-up, sign-in, and viewing or managing your own account. Built with NestJS, with its own SQLite database.

## Run it

```bash
npm install
cp .env.example .env   # then set JWT_SECRET; the file explains how
npm run start:dev
```

It listens on http://localhost:3001. The database file is created on first start.

## Endpoints

| Endpoint | Body | Needs a token |
| --- | --- | --- |
| `POST /auth/sign-up` | `email`, `displayName`, `password` (12+ characters) | no |
| `POST /auth/sign-in` | `email`, `password` | no |
| `GET /accounts/me` | | yes |
| `PATCH /accounts/me` | any of `email`, `displayName` | yes |
| `PUT /accounts/me/password` | `currentPassword`, `newPassword` | yes |
| `DELETE /accounts/me` | `password` | yes |

Sign-in returns an `accessToken` that lasts one hour. Send it as `Authorization: Bearer <accessToken>`.

## Using the token in other services

Tokens are JWTs signed with `JWT_SECRET` (HS256), with issuer `account-service` and audience `e-market`. The `sub` claim is the account id. A service with the same `JWT_SECRET` can check a token without calling this one: copy `listing-service/src/jwt-auth.provider.ts`.

Because other services only check the signature, a deleted account's token keeps working there until it expires.

## Tests

```bash
npm test
npm run test:e2e
```
