# Bidz: CONTRACT between the frontend and the services

This file tells every service owner exactly what the frontend will call and what it expects back.
If your service does what is written here, the frontend works with it. No frontend change is needed.

- Frontend: **Next.js (App Router) + TypeScript + Tailwind**. One app for all services.
- Services: NestJS, each with its **own folder and its own MongoDB**. No SQLite.
- Until your service is ready, the frontend runs on mock data. Mock rules are in `src/mocks/db.ts` and the `mock` side of each file in `src/api/`. They show how each rule should behave.

## 1. How to switch the frontend to your service

Open `.env.local` in the frontend folder. Each service has a flag and a URL:

```
NEXT_PUBLIC_MOCK_LISTINGS=false
NEXT_PUBLIC_LISTINGS_URL=http://localhost:3002
```

Restart `npm run dev` after changing it. `false` means the frontend calls your real service.
The calls are written in the `real` object at the bottom of `src/api/<service>.ts`.
If your endpoint or field is named differently, tell the frontend owner, or change that one file.

Switch **one service at a time**. Start with Account, because every other service needs its JWT.

| Service        | Flag                             | URL variable                    | Default port |
| -------------- | -------------------------------- | ------------------------------- | ------------ |
| Account        | `NEXT_PUBLIC_MOCK_ACCOUNT`       | `NEXT_PUBLIC_ACCOUNT_URL`       | 3001         |
| Listing        | `NEXT_PUBLIC_MOCK_LISTINGS`      | `NEXT_PUBLIC_LISTINGS_URL`      | 3002         |
| Offers         | `NEXT_PUBLIC_MOCK_OFFERS`        | `NEXT_PUBLIC_OFFERS_URL`        | 3003         |
| Balance        | `NEXT_PUBLIC_MOCK_BALANCE`       | `NEXT_PUBLIC_BALANCE_URL`       | 3004         |
| Deal           | `NEXT_PUBLIC_MOCK_DEAL`          | `NEXT_PUBLIC_DEAL_URL`          | 3005         |
| Notification   | `NEXT_PUBLIC_MOCK_NOTIFICATIONS` | `NEXT_PUBLIC_NOTIFICATIONS_URL` | 3006         |
| Administration | `NEXT_PUBLIC_MOCK_ADMIN`         | `NEXT_PUBLIC_ADMIN_URL`         | 3007         |
| Chatting       | (no mock)                        | `NEXT_PUBLIC_CHATTING_URL`      | 3008         |

The frontend itself runs on port 3000.

## 2. Rules for every service

**CORS.** The browser calls your service directly, so allow the frontend origin:

```ts
app.enableCors({ origin: "http://localhost:3000" });
```

**Auth.** Every request (except sign in and sign up) has the header `Authorization: Bearer <JWT>`.
The JWT comes from the Account service. It must contain:

- `sub`: the user id
- `role`: `member` or `admin` (the Administration service needs it)

**IDs.** Mongo `_id` is fine. The frontend renames `_id` to `id`. Other services refer to users, listings, offers and deals by that id as a string.

**Money.** Stored and sent as **integer cents**: `priceCents`, `amountCents`. The frontend divides by 100. Credits are plain integers, not cents.

**Dates.** ISO strings, like `2026-12-19T10:30:00.000Z`.

**Lists.** Either a plain array `[...]` or `{ "items": [...], "total": 12 }`. Both work.

**Errors.** Use the real HTTP status and a body with a `message`. The frontend shows `message` to the user as written, so write it for a person.

```json
{ "statusCode": 409, "message": "You already have a pending offer on this listing." }
```

`message` can also be an array of texts (Nest validation does that). The frontend joins them.

| Status | When                                            |
| ------ | ----------------------------------------------- |
| 400    | Bad input                                       |
| 401    | Not signed in                                   |
| 402    | Not enough credits                              |
| 403    | Signed in but not allowed (wrong user or role)  |
| 404    | Not found                                       |
| 409    | Rule broken (duplicate, wrong state)            |

**Service to service calls.** The frontend never moves credits, creates deals or sends notifications by itself.
The services do it by calling each other from the backend (see section 11).

---

## 3. Account service

Features: Sign-in / Sign-up, View / Manage Account.

| Feature          | Call                                                                 | Returns                |
| ---------------- | -------------------------------------------------------------------- | ---------------------- |
| Sign up          | `POST /auth/register` `{ name, email, password, location }`         | `{ accessToken }`      |
| Sign in          | `POST /auth/login` `{ email, password }`                             | `{ accessToken }`      |
| View my account  | `GET /users/me`                                                      | User                   |
| Manage account   | `PATCH /users/me` `{ bio }`                                          | User                   |
| Look up members  | `GET /users?ids=id1,id2,id3`                                         | `User[]` (public data) |

```json
{
  "id": "u_1",
  "name": "Nadia Haddad",
  "handle": "@nadia.archive",
  "email": "nadia@bidz.example",
  "location": "Zamalek, Cairo",
  "bio": "Collecting ceramics and cameras.",
  "joined": "2023",
  "rating": 4.92,
  "reviewCount": 24,
  "verified": true,
  "status": "active",
  "role": "member"
}
```

- `status`: `active` or `suspended`. A suspended user cannot sign in (return 403 with a message).
- `role`: `member` or `admin`.
- Sign up gives the new member their welcome credits by asking the Balance service (10 credits).
- `rating` and `reviewCount` are updated when the Deal service saves a review (see Deal).
- `GET /users?ids=` must not return passwords or anything private.
- The Administration service suspends and reinstates users, so it needs a way to change `status` here (backend to backend).

## 4. Listing service

Features: Create Listing, Manage Listing, View All Listings, View Listing Details.
The Market pages (Browse, Search, Filter, Details) also use this service.

| Feature                          | Call                                                                 |
| -------------------------------- | -------------------------------------------------------------------- |
| Browse, search, filter           | `GET /listings?q&category&condition&location&maxPriceCents&sort`     |
| View listing details             | `GET /listings/:id`                                                  |
| View all my listings             | `GET /listings/mine`                                                 |
| Create listing                   | `POST /listings`                                                     |
| Manage: edit, mark as sold       | `PATCH /listings/:id`                                                |
| Manage: remove                   | `DELETE /listings/:id` (sets status `removed`, not a hard delete)    |
| Ask a question (any member)      | `POST /listings/:id/questions` `{ question }`                        |
| Answer a question (seller only)  | `PATCH /listings/:id/questions/:questionId` `{ answer }`             |

```json
{
  "id": "l_1",
  "title": "Leica M3 Double-Stroke + 50mm Summicron Rigid",
  "category": "Cameras & Optics",
  "condition": "Very Good",
  "priceCents": 145000,
  "currency": "USD",
  "location": "Heliopolis, Cairo",
  "sellerId": "u_3",
  "featured": true,
  "offerCount": 4,
  "images": ["https://example.com/photo1.jpg"],
  "summary": "Shutter speeds accurate across all curtains.",
  "specs": { "History": "Single owner since 2014", "Included": "Lens cap, half-case", "Meetup": "Public cafe" },
  "qa": [{ "id": "q_1", "author": "Nadia Haddad", "question": "Any haze?", "answer": "Clean glass." }],
  "status": "active",
  "createdAt": "2026-11-19T10:00:00.000Z"
}
```

- `condition` is one of: `New / Unused`, `Like New`, `Very Good`, `Good`, `Fair`.
- `status` is `active`, `sold` or `removed`.
- `category` is one of: `Cameras & Optics`, `Furniture & Objects`, `Audio & Hi-Fi`, `Books & Print`, `Ceramics`, `Watches & Tools`.
- Browse and search return **only `active`** listings.
- Query rules: `q` matches title, summary and category (case-insensitive). `location` matches if the listing location contains the text (for example `Maadi`). `sort` is `featured` (featured first), `price-asc`, `price-desc` or `offers` (most offers first).
- `GET /listings/:id` returns 404 for a `removed` listing, except for an admin.
- Create: the body is
  `{ title, category, condition, priceCents, location, summary, history, images }`.
  `sellerId` comes from the JWT. The service builds `specs.History` from `history`.
- Edit: the body can contain any of `title, priceCents, summary, condition, category, location, status`.
  Only the seller can edit or remove (403 otherwise). Marking as sold is `{ "status": "sold" }`.
- Questions and answers return the **whole updated listing**.
- `offerCount` is the number of offers placed on the listing. The Offers service tells the Listing service when one is placed (or the Listing service asks Offers).
- Images are plain URLs for now. File upload would need a separate upload endpoint.
- The Administration service removes and restores listings, so the Listing service needs a backend-to-backend way to change `status` (to `removed` and back to `active`).

## 5. Offers service

Features: Place / Withdraw Offer, View Offer Status, Respond to Offers.

| Feature                          | Call                                                           |
| -------------------------------- | -------------------------------------------------------------- |
| Place offer (buyer)              | `POST /offers` `{ listingId, amountCents, message, meetupNote }` |
| View offer status (buyer)        | `GET /offers/sent`                                             |
| View received offers (seller)    | `GET /offers/received`                                         |
| Respond: accept (seller)         | `POST /offers/:id/accept`                                      |
| Respond: decline (seller)        | `POST /offers/:id/reject`                                      |
| Withdraw (buyer)                 | `POST /offers/:id/withdraw`                                    |

Each action returns the updated offer. The lists are newest first.

```json
{
  "id": "o_1",
  "listingId": "l_1",
  "buyerId": "u_1",
  "sellerId": "u_3",
  "amountCents": 132000,
  "creditCost": 1,
  "message": "Can meet Tuesday afternoon.",
  "meetupNote": "Korba Square, Heliopolis",
  "status": "pending",
  "createdAt": "2026-12-19T09:00:00.000Z"
}
```

`status`: `pending`, `accepted`, `rejected`, `withdrawn` or `completed`.

Rules (the mock in `src/api/offers.ts` follows them exactly):

1. Place: the listing must be `active` (404 otherwise).
2. You cannot offer on your own listing (400).
3. The amount must be greater than 0 (400).
4. One **pending** offer per buyer per listing (409 if repeated).
5. The buyer needs at least 1 credit (402). Placing an offer **takes 1 credit** (`creditCost`) from the buyer through the Balance service.
6. Empty `message` becomes a default text. Empty `meetupNote` becomes the listing location.
7. Decline (seller only) and withdraw (buyer only) work only on `pending` offers (403 for the wrong person, 409 for a wrong state). Both **refund the 1 credit** through the Balance service.
8. Accept (seller only, `pending` only): only one accepted offer per listing at a time (409 otherwise). Accepting makes the Deal service **create a deal** for this offer.
9. When the deal is completed, the Deal service sets the offer to `completed`.
10. Notifications: a new offer notifies the seller (link `/offers?tab=received`). Accept notifies the buyer (link `/chatting?offerId=<offerId>&listingId=<listingId>`). Decline notifies the buyer (link `/balance`).

## 6. Balance service

Features: Add Balance, View Balance (and history).

| Feature        | Call                                              | Returns                      |
| -------------- | ------------------------------------------------- | ---------------------------- |
| View balance   | `GET /balance/me`                                 | `{ "credits": 18 }`          |
| View history   | `GET /balance/ledger`                             | `LedgerEntry[]`, newest first |
| Add balance    | `POST /balance/top-up` `{ amount }`               | `{ "credits": 28 }`          |

```json
{ "id": "c_1", "type": "grant", "delta": 15, "label": "Welcome member allocation", "createdAt": "2026-10-01T10:00:00.000Z" }
```

- `type`: `grant` (added credits), `spend` (offer stake), `refund` (stake returned), `earn` (deal bonus).
- `delta`: positive for gains, negative for spends.
- Top-up amounts the frontend sends: 5, 10 or 25. There is no real payment. It is a simulated pack.
- The frontend only calls the three endpoints above. The other changes are done by other services calling Balance from the backend. Balance should expose internal calls like:
  - `grant(userId, amount, label)`: used by Account on sign up (10 credits).
  - `spend(userId, amount, label)`: used by Offers when an offer is placed. It returns 402 if there are not enough credits.
  - `refund(userId, amount, label)`: used by Offers on decline and withdraw.
  - `earn(userId, amount, label)`: used by Deal when a deal completes (+2 for each side).
- Credits never go below 0.

## 7. Deal service

Features: Confirm Deal, View Deal, Rate Parties.

| Feature                         | Call                                              |
| ------------------------------- | ------------------------------------------------- |
| View deals (buyer or seller)    | `GET /deals`                                      |
| Confirm deal                    | `POST /deals/:id/confirm`                         |
| Rate the other party            | `POST /deals/:id/reviews` `{ rating, comment }`   |
| Ratings a member received       | `GET /reviews?revieweeId=<userId>`                |

```json
{
  "id": "d_1",
  "offerId": "o_1",
  "listingId": "l_1",
  "buyerId": "u_1",
  "sellerId": "u_3",
  "amountCents": 132000,
  "status": "accepted",
  "buyerConfirmed": true,
  "sellerConfirmed": false,
  "buyerRated": false,
  "sellerRated": false,
  "createdAt": "2026-12-19T09:30:00.000Z",
  "completedAt": null
}
```

```json
{
  "id": "r_1",
  "dealId": "d_4",
  "reviewerId": "u_3",
  "revieweeId": "u_1",
  "rating": 5,
  "comment": "Punctual and clear communication.",
  "listingTitle": "Vintage Manual Chronograph Field Watch",
  "createdAt": "2026-12-08T10:00:00.000Z"
}
```

Rules:

1. A deal is created when the Offers service accepts an offer. It starts as `accepted` with both confirmations `false`.
2. Confirm: only the buyer or the seller of that deal (403 otherwise). Each side confirms their own part. A completed deal cannot be confirmed again (409).
3. When **both** sides confirmed: `status` becomes `completed`, `completedAt` is set, the offer becomes `completed`, and **each side gets +2 credits** through the Balance service. Both are notified (link `/deals`).
4. When only one side confirmed, the other side is notified (link `/deals`).
5. Rate: only after the deal is `completed` (409 before). This is so nobody can rate a stranger and hurt their reputation.
6. Only the buyer or seller of that deal can rate (403). **One rating per side** (409 if repeated). `rating` is 1 to 5 (400 otherwise). An empty comment gets a default text.
7. A saved review sets `buyerRated` or `sellerRated` on the deal, and updates the rated member's `rating` (average) and `reviewCount` in the Account service.
8. The rating call returns the updated deal. `GET /reviews` returns newest first.

## 8. Notification service

Features: View Notification, Manage Notification.

| Feature                 | Call                                    | Returns            |
| ----------------------- | --------------------------------------- | ------------------ |
| View notifications      | `GET /notifications`                    | newest first       |
| Unread number           | `GET /notifications/unread-count`       | `{ "count": 2 }`   |
| Manage: mark one read   | `POST /notifications/:id/read`          | nothing            |
| Manage: mark all read   | `POST /notifications/read-all`          | nothing            |

```json
{
  "id": "n_1",
  "userId": "u_1",
  "title": "Offer accepted on Leica M3",
  "detail": "Claire Beaumont accepted $1,320. Your conversation is open.",
  "createdAt": "2026-12-19T09:30:00.000Z",
  "read": false,
  "link": "/chatting?offerId=o_1&listingId=l_1"
}
```

- Every call is for the signed-in user only.
- `link` is a path **inside the frontend**. When the user clicks the notification, the app goes there.
  Links used: `/offers?tab=received`, `/deals`, `/balance`, `/listings`, `/chatting?offerId=...&listingId=...`.
- Notifications are created by the other services (new offer, offer accepted or declined, deal confirmation, deal completed, listing removed by an admin). Notification should expose an internal call such as `notify(userId, title, detail, link)`.

## 9. Administration service

Features: Manage Listings, Manage User Accounts, View Statistics.
Every `/admin/...` call needs `role = admin` in the JWT, otherwise 403.

| Feature                                     | Call                                      |
| ------------------------------------------- | ----------------------------------------- |
| Report a listing (any signed-in member)     | `POST /reports` `{ listingId, reason }`   |
| Manage Listings: open reports               | `GET /admin/reports`                      |
| Manage Listings: dismiss a report           | `POST /admin/reports/:id/dismiss`         |
| Manage Listings: all listings               | `GET /admin/listings`                     |
| Manage Listings: remove a listing           | `POST /admin/listings/:id/remove`         |
| Manage Listings: restore a listing          | `POST /admin/listings/:id/restore`        |
| Manage User Accounts: all members           | `GET /admin/users`                        |
| Manage User Accounts: suspend               | `POST /admin/users/:id/suspend`           |
| Manage User Accounts: reinstate             | `POST /admin/users/:id/reinstate`         |
| View Statistics                             | `GET /admin/stats`                        |

```json
{ "id": "rp_1", "listingId": "l_5", "reporterId": "u_1", "reason": "Photo does not look like the real item.", "status": "open", "createdAt": "2026-12-19T08:00:00.000Z" }
```

```json
{
  "users": 5, "suspendedUsers": 0,
  "activeListings": 6, "soldListings": 0, "removedListings": 0,
  "offers": 5, "pendingOffers": 2,
  "deals": 3, "completedDeals": 2,
  "openReports": 1
}
```

- Report `status`: `open`, `dismissed` or `actioned`. `GET /admin/reports` returns only `open` ones.
- The report call is open to any signed-in member (not admin only). The same member cannot send a second **open** report for the same listing (409). Reporting a missing listing gives 404.
- Remove: sets the listing to `removed` in the Listing service, changes the open reports for it to `actioned`, and notifies the seller ("Your listing was removed", link `/listings`).
- Restore: sets the listing back to `active`.
- `GET /admin/listings` returns every listing in the Listing format (section 4), including `removed` and `sold` ones.
- `GET /admin/users` returns every member in the User format (section 3).
- An admin cannot be suspended (400). Suspended members cannot sign in.
- `GET /admin/stats` counts come from the other services or from your own copy of the data.

## 10. Chatting service

Chatting is its own service. The frontend does **not** mock it. It only reserves room for it.

- Pages: `/chatting` and `/chatting/<conversationId>`.
- The frontend passes these to the Chatting component: `conversationId`, `offerId`, `listingId`, and the signed-in user.
- Links into it: the Chatting button on accepted offers and on deals, and the notification link `/chatting?offerId=...&listingId=...`.
- The Chatting team owns **one file** in the frontend: `src/chatting/ChattingPanel.tsx`. It already exists with a placeholder inside. They build their screen in it and nothing else in the frontend needs to change. Call your service with `request("chatting", path)` from `src/lib/http.ts`. That function adds the JWT and handles errors.
- The page frame (title, link back to the listing and to Deal, sign-in check) is `src/components/ChattingScreen.tsx`. It passes these props to `ChattingPanel`: `conversationId`, `offerId`, `listingId` (each is an empty text when not given) and `currentUser`.
- There is no mock for Chatting. `NEXT_PUBLIC_CHATTING_URL` is the only setting.
- Needed features: View Conversations, Send Messages.
- Suggested shape: one conversation per listing and buyer. A message is
  `{ id, conversationId, senderId, text, createdAt }`.
- A conversation opens when an offer is accepted (the Offers service or the Chatting service decides how, but the link above must work with `offerId` and `listingId`).

---

## 11. Who calls whom (backend to backend)

| When                              | Caller         | Calls                                                  |
| --------------------------------- | -------------- | ------------------------------------------------------ |
| Sign up                           | Account        | Balance: grant 10 credits                              |
| Place offer                       | Offers         | Listing (is it active, who is the seller), Balance: spend 1, Notification |
| Decline or withdraw               | Offers         | Balance: refund 1, Notification (decline)              |
| Accept offer                      | Offers         | Deal: create deal, Notification, Chatting: open conversation |
| Both confirm a deal               | Deal           | Offers: set `completed`, Balance: earn +2 for each side, Notification |
| Save a review                     | Deal           | Account: update `rating` and `reviewCount`             |
| Remove or restore listing (admin) | Administration | Listing: change status, Notification (seller)          |
| Suspend or reinstate (admin)      | Administration | Account: change `status`                               |

The JWT secret and audience are shared, so every service can read the same token.

## 12. Checklist before you say "my service is done"

1. CORS allows `http://localhost:3000`.
2. Your service reads the JWT and takes the user id from `sub`.
3. Every endpoint above exists and returns the fields shown (names must match exactly).
4. Money is in cents. Dates are ISO strings.
5. Wrong input or a broken rule gives the right status and a readable `message`.
6. Set your flag to `false` in `.env.local`, restart the frontend, and click through your pages.
   Compare with the mock version by setting the flag back to `true`. It should behave the same.
7. Tell the frontend owner about anything you had to name differently.
