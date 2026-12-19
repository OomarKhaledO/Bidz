# What the Administration service needs from the other services

The Administration service calls these endpoints on the other services (backend to backend).
It passes on the admin's own JWT, so each service must accept a token with `role = admin` on these calls.
The flags in `.env` choose fake or real: set `FAKE_<SERVICE>=false` when the service is ready.

## Listing service (FAKE_LISTINGS, LISTING_SERVICE_URL)

| Call | Needed for | Notes |
| --- | --- | --- |
| `GET /listings/:id` | report, remove, restore | Must also give a removed listing when the caller is an admin. 404 when the listing does not exist. |
| `GET /listings/all` | Manage Listings | Every listing of every status. Admin only. A plain array or `{ items: [...] }` both work. Declare this route before `/listings/:id`. |
| `PATCH /listings/:id` with `{ "status": "removed" }` or `{ "status": "active" }` | remove, restore | Normally only the seller can edit. An admin must be allowed to change the status. Gives back the updated listing. |

## Notification service (FAKE_NOTIFICATIONS, NOTIFICATION_SERVICE_URL)

| Call | Needed for | Notes |
| --- | --- | --- |
| `POST /notifications` with `{ userId, title, detail, link }` | seller is told the listing was removed | Creates a notification for `userId` (not for the caller). An admin token must be allowed to do this. |

If the Notification service fails, the removal still succeeds and only a warning is logged.

## Account service (FAKE_ACCOUNTS, ACCOUNT_SERVICE_URL)

| Call | Needed for | Notes |
| --- | --- | --- |
| `GET /users/all` | Manage User Accounts | Every user in the full User format (section 3), including `role`, `status` and `email`. Admin only. A plain array or `{ items: [...] }` both work. Declare this route before `/users/:id` if you have one. |
| `PATCH /users/:id/status` with `{ "status": "suspended" }` or `{ "status": "active" }` | suspend, reinstate | Admin only. Gives back the updated user, or 404. A suspended user must get 403 when signing in. |

The Administration service itself refuses to suspend an admin (400), so the Account service does not need to check that.

## Offers service (FAKE_OFFERS, OFFERS_SERVICE_URL)

| Call | Needed for | Notes |
| --- | --- | --- |
| `GET /offers/all` | View Statistics | Every offer of every member, any status, in the Offer format (section 5). Admin only. A plain array or `{ items: [...] }` both work. Declare this route before `/offers/:id` if you have one. |

## Deal service (FAKE_DEALS, DEAL_SERVICE_URL)

| Call | Needed for | Notes |
| --- | --- | --- |
| `GET /deals/all` | View Statistics | Every deal of every member, any status, in the Deal format (section 7). Admin only. A plain array or `{ items: [...] }` both work. Declare this route before `/deals/:id` if you have one. |

## Summary: what each owner has to add

| Service | New calls for Administration |
| --- | --- |
| Account | `GET /users/all`, `PATCH /users/:id/status` |
| Listing | `GET /listings/all`, admin may read a removed listing, admin may `PATCH /listings/:id` the status |
| Notification | `POST /notifications` with a `userId` |
| Offers | `GET /offers/all` |
| Deal | `GET /deals/all` |

The "all" routes must be declared before any `/:id` route in the controller, or Nest reads the word `all` as an id.
