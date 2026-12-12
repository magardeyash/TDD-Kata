# Architecture & Design Decisions

This document records the stack choices and specification decisions for the Event Ticket Booking System.

## 1. Tech Stack

| Layer | Choice | Rationale |
| --- | --- | --- |
| Backend | Node.js + TypeScript + Express | Fast to TDD, explicit Controller → Service → Repository layering |
| Database | File-based SQLite (`DATABASE_URL="file:./dev.db"`) | Real DB (strictly not `:memory:`), zero external setup for fresh clones |
| ORM | Prisma | Type-safe queries, migrations, and transaction support |
| Validation | Zod | Declarative schemas with structured field errors |
| Auth | `jsonwebtoken` + `bcrypt` | Standard stateless JWT auth and password hashing |
| Backend Tests | Vitest + Supertest | Fast unit and HTTP integration tests with coverage |
| Frontend | React + Vite + TypeScript + Tailwind + React Router | Responsive SPA matching the assessment brief |
| Frontend Tests | Vitest + React Testing Library + MSW | Component-level TDD with mocked API responses |
| Lint & Format | ESLint + Prettier | Consistent code style across the codebase |

## 2. Specification & Domain Decisions

1. **Database Engine & Concurrency (R7):**
   Use Prisma with a file-based SQLite database (`DATABASE_URL="file:./dev.db"`). Concurrent bookings for the last seats are guarded inside a Prisma transaction using an atomic conditional update (`UPDATE Event SET seatsAvailable = seatsAvailable - ? WHERE id = ? AND seatsAvailable >= ?`) with a verified affected row count so seats can never be oversold. `PrismaTransactionRunner` (`backend/src/repositories/transaction-runner.ts`) serializes in-process SQLite write transactions and retries transient SQLite lock/timeout errors (`P1008`, `P2028`, `P2034`, `P2010`), preventing `SQLITE_BUSY` 500s under high parallel load while preserving DB-level atomicity.

2. **Money Representation & Currency:**
   Store `ticketPrice` and `totalPrice` as `Decimal` / `NUMERIC(10, 2)` in the database (never floating-point). Accept and return standard major units (e.g., `500` or `500.00`) in JSON API payloads so `totalPrice = ticketPrice * tickets` works directly. Display the `₹` currency symbol consistently in the UI.

3. **Upcoming Events List (`GET /api/events`):**
   Return a plain JSON array (`[...]`) of upcoming events sorted by `startsAt` ascending. `limit` and `offset` query parameters are optional; when omitted, return the full list.

4. **Search Scope (`GET /api/events/search`):**
   Search results exclude past events (`startsAt > now`), matching the upcoming-only behaviour of `GET /api/events`.

5. **Deleting Events with Confirmed Bookings:**
   Reject `DELETE /api/events/:id` with `409 Conflict` when the event has one or more `confirmed` bookings.

6. **Updating `seatsAvailable`:**
   `PUT /api/events/:id` cannot modify `seatsAvailable` directly (ignored/rejected by the update schema). Seats can only be increased via `POST /api/events/:id/add-seats` (R8).

7. **Admin Creation:**
   `POST /api/auth/register` never accepts a `role` field and always assigns `USER`. Admin accounts are provisioned via the idempotent seed script using environment-configured credentials.

8. **Wrong Owner on Cancellation (R5):**
   If a user attempts to cancel a booking owned by another user, return `403 Forbidden` and leave `seatsAvailable` unchanged.

9. **Time Determinism:**
   Store all timestamps in UTC, exchange ISO 8601 strings over the API, and inject a `Clock` interface into services so tests control "now" deterministically.
