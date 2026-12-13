# API Reference

All responses are JSON. Unless noted as **public**, endpoints require `Authorization: Bearer <token>`.
Security headers are applied via `helmet`, and CORS is configured via `CORS_ORIGIN`.

## Error Format

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable explanation",
    "details": []
  }
}
```

Unexpected server errors return `500 Internal Server Error` with `code: "INTERNAL_ERROR"` and a generic message without stack traces or internal details.

## Health

### `GET /health` (public)

Returns service health status.

**Responses:**
- `200 OK` — `{ "status": "ok" }`.

## Authentication

### `POST /api/auth/register` (public)

Registers a new standard `USER` account. Any `role` field in the request body is ignored.

**Request Body:**

```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "Password123!"
}
```

**Responses:**
- `201 Created` — Public user object (`id`, `name`, `email`, `role`, `createdAt`; never includes `passwordHash`).
- `400 Bad Request` — `VALIDATION_ERROR` with field-level `details`.
- `409 Conflict` — `EMAIL_ALREADY_EXISTS` when the email (case-insensitive) is already registered.
- `429 Too Many Requests` — `RATE_LIMIT_EXCEEDED` when authentication rate limits are exceeded.

### `POST /api/auth/login` (public)

Authenticates a user and returns a signed JWT.

**Request Body:**

```json
{
  "email": "alice@example.com",
  "password": "Password123!"
}
```

**Responses:**
- `200 OK` — `{ "token": "<jwt>", "user": { ... } }`.
- `400 Bad Request` — `VALIDATION_ERROR` with field-level `details`.
- `401 Unauthorized` — `INVALID_CREDENTIALS` for unknown email or wrong password.
- `429 Too Many Requests` — `RATE_LIMIT_EXCEEDED` when authentication rate limits are exceeded.

## Events

### `POST /api/events` (`ADMIN` only)

Creates a new event.

**Request Body:**

```json
{
  "eventCode": "CONCERT-101",
  "name": "Indie Live",
  "venue": "Pune Amphitheatre",
  "category": "concert",
  "startsAt": "2027-11-01T18:30:00.000Z",
  "ticketPrice": 999.5,
  "seatsAvailable": 120
}
```

**Responses:**
- `201 Created` — Created event object.
- `400 Bad Request` — `VALIDATION_ERROR` (negative price, non-integer/negative seats, unknown category, invalid ISO 8601 `startsAt`, missing fields).
- `401 Unauthorized` — Missing or invalid JWT.
- `403 Forbidden` — Caller does not have `ADMIN` role.
- `409 Conflict` — `EVENT_CODE_ALREADY_EXISTS` (case-insensitive).

### `GET /api/events` (authenticated)

Returns a plain JSON array (`[...]`) of upcoming events (`startsAt > now`), sorted by `startsAt` ascending.

**Query Parameters (optional):**
- `limit` — Integer `>= 1`
- `offset` — Integer `>= 0`

**Responses:**
- `200 OK` — Array of upcoming event objects.
- `400 Bad Request` — `VALIDATION_ERROR` if `limit` or `offset` is invalid.
- `401 Unauthorized` — Missing or invalid JWT.

### `GET /api/events/search` (authenticated)

Searches upcoming events (`startsAt > now`) using optional combinable query parameters (AND semantics), sorted by `startsAt` ascending. Past events are always excluded.

**Query Parameters (all optional):**
- `name` — Case-insensitive partial match on event name
- `venue` — Case-insensitive partial match on venue
- `category` — Exact match (`concert` | `conference` | `sports` | `theatre`)
- `dateFrom` — Inclusive lower bound on `startsAt` (ISO 8601 datetime with offset)
- `dateTo` — Inclusive upper bound on `startsAt` (ISO 8601 datetime with offset)
- `minPrice` — Inclusive lower bound on `ticketPrice` (`>= 0`)
- `maxPrice` — Inclusive upper bound on `ticketPrice` (`>= 0`)

**Responses:**
- `200 OK` — Array of matching upcoming event objects (`[]` if none match).
- `400 Bad Request` — `VALIDATION_ERROR` for invalid types/formats, unknown category, `dateFrom > dateTo`, or `minPrice > maxPrice`.
- `401 Unauthorized` — Missing or invalid JWT.

### `PUT /api/events/:id` (`ADMIN` only)

Updates provided fields of an existing event. `seatsAvailable` cannot be modified directly via this endpoint and is stripped from the payload.

**Responses:**
- `200 OK` — Updated event object.
- `400 Bad Request` — `VALIDATION_ERROR`.
- `401 Unauthorized` — Missing or invalid JWT.
- `403 Forbidden` — Caller does not have `ADMIN` role.
- `404 Not Found` — `EVENT_NOT_FOUND`.
- `409 Conflict` — `EVENT_CODE_ALREADY_EXISTS` when changing `eventCode` to one owned by another event.

### `DELETE /api/events/:id` (`ADMIN` only)

Deletes an event by ID.

**Responses:**
- `204 No Content` — Event deleted.
- `401 Unauthorized` — Missing or invalid JWT.
- `403 Forbidden` — Caller does not have `ADMIN` role.
- `404 Not Found` — `EVENT_NOT_FOUND`.
- `409 Conflict` — `EVENT_HAS_CONFIRMED_BOOKINGS` when the event has confirmed bookings.

### `POST /api/events/:id/add-seats` (`ADMIN` only)

Increments `seatsAvailable` by a positive integer `seats`.

**Request Body:**

```json
{
  "seats": 25
}
```

**Responses:**
- `200 OK` — Updated event object with incremented `seatsAvailable`.
- `400 Bad Request` — `VALIDATION_ERROR` (`seats` must be an integer `>= 1`).
- `401 Unauthorized` — Missing or invalid JWT.
- `403 Forbidden` — Caller does not have `ADMIN` role.
- `404 Not Found` — `EVENT_NOT_FOUND`.

## Bookings

### `POST /api/events/:id/book` (authenticated)

Books `tickets` seats for an upcoming event atomically, snapshotting `totalPrice = ticketPrice * tickets` at booking time.

**Request Body:**

```json
{
  "tickets": 2
}
```

**Responses:**
- `201 Created` — Confirmed booking object (`id`, `userId`, `eventId`, `tickets`, `totalPrice`, `bookedAt`, `status`, `cancelledAt`).
- `400 Bad Request` — `VALIDATION_ERROR` (`tickets` must be an integer `>= 1`).
- `401 Unauthorized` — Missing or invalid JWT.
- `404 Not Found` — `EVENT_NOT_FOUND`.
- `409 Conflict` — `INSUFFICIENT_SEATS` (requested tickets exceed `seatsAvailable` or sold out) or `EVENT_ALREADY_STARTED` (`startsAt <= now`).

### `GET /api/bookings/me` (authenticated)

Returns all bookings for the authenticated user, sorted newest first (`bookedAt` descending), each including an `event` summary object (`id`, `eventCode`, `name`, `venue`, `category`, `startsAt`, `ticketPrice`).

**Responses:**
- `200 OK` — Array of user booking objects with `event` summaries (`[]` if none).
- `401 Unauthorized` — Missing or invalid JWT.

### `POST /api/bookings/:id/cancel` (authenticated, owner only)

Atomically cancels a `confirmed` booking before the event starts, setting `status` to `cancelled`, recording `cancelledAt`, and restoring `tickets` to `event.seatsAvailable`.

**Responses:**
- `200 OK` — Updated cancelled booking object.
- `401 Unauthorized` — Missing or invalid JWT.
- `403 Forbidden` — `FORBIDDEN` when caller is not the booking owner.
- `404 Not Found` — `BOOKING_NOT_FOUND`.
- `409 Conflict` — `BOOKING_ALREADY_CANCELLED` or `EVENT_ALREADY_STARTED`.
