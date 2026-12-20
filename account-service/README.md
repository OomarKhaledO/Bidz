# Account service

Sign-up, sign-in and member accounts, as described in section 3 of `frontend/CONTRACT.md`. Built with NestJS and MongoDB. Runs on port 3001.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` to your connection string, ending in this service's own database name: `...mongodb.net/bidz-account`.
4. Set `JWT_SECRET`. Every service needs the same value.
5. `npm run start:dev`

Never commit `.env`. When deploying, set the same names as environment variables, and set `FRONTEND_URL` to the frontend's real address.

## Endpoints

| Endpoint | Who | What it does |
| --- | --- | --- |
| `POST /auth/register` `{ name, email, password, location }` | anyone | Creates a member and returns `{ accessToken }` |
| `POST /auth/login` `{ email, password }` | anyone | Returns `{ accessToken }`. 403 for a suspended member. |
| `GET /users/me` | signed in | Your account |
| `PATCH /users/me` `{ bio }` | signed in | Edits your bio |
| `GET /users?ids=id1,id2` | anyone | Members' public data, without the email |
| `GET /users/all` | admin | Every member, for Administration |
| `PATCH /users/:id/status` `{ status }` | admin | `active` or `suspended`, for Administration |
| `PATCH /users/:id/rating` `{ rating, reviewCount }` | another service | Saves a member's new average, for Deal |

## The token

A token is a JWT signed with `JWT_SECRET` (HS256) that lasts one hour. It holds `sub` (the user id), `role`, `name` and the audience `e-market`.

A suspended member can't sign in again, and this service refuses their token right away. Other services accept it until it expires.

## Calls from another service

Some calls must come from a service, not from a person. The calling service signs its own short token with the shared `JWT_SECRET`:

```ts
// with JwtService from @nestjs/jwt
const token = await this.jwtService.signAsync(
  { sub: 'deal-service', role: 'service' },
  { audience: 'e-market', expiresIn: '1m' },
);
```

## Welcome credits

When `BALANCE_SERVICE_URL` is set, each sign-up calls `POST /balance/grant` `{ userId, amount: 10, label }` on the Balance service with a `role: service` token. If that fails, the sign-up still succeeds and an error is logged. The path is a suggestion, because the contract doesn't name one.

## Make someone an admin

Everyone signs up as a member. To make an admin, change `role` to `admin` on their document in the `users` collection, then have them sign in again.

## Tests

```bash
npm test
npm run test:e2e
```

The e2e tests use a throwaway local MongoDB, never the one in `.env`. The first run downloads it once (about 900 MB on Windows).
