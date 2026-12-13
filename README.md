# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built strictly with **Test-Driven Development (Red-Green-Refactor)**, featuring a layered Node.js/TypeScript/Express REST API backed by SQLite via Prisma and a responsive React + TypeScript + Tailwind SPA.

---

## 1. Project Overview

StagePass allows users to browse upcoming events, filter by multiple criteria, book tickets with atomic seat reservation, and manage or cancel their bookings. Administrators can create, edit, delete, and add seats to events.

### Key Features

- **Authentication & Role-Based Access:** JWT authentication with `bcrypt` password hashing, `USER` and `ADMIN` roles, and rate-limited auth endpoints.
- **Event Management (Admin):** Create, update, delete (blocked with `409` if confirmed bookings exist), and add seats (`R8`), with case-insensitive unique event codes (`R1`).
- **Upcoming Events & Search:** Upcoming-only listing sorted by start date (`R9`), plus combinable filters for name, venue, category, date range, and price range (`AND` semantics).
- **Atomic Ticket Booking & Cancellation:**
  - Strict ticket count validation (`1 <= tickets <= seatsAvailable`, `R2`) and future-event enforcement (`R3`).
  - Price snapshot at booking time (`totalPrice = ticketPrice * tickets`, `R4`) using `Decimal` / `NUMERIC(10, 2)` and `₹` currency formatting.
  - Concurrency-safe seat decrement inside a Prisma transaction (`R7`) so parallel requests never oversell.
  - Owner-only cancellation before event start (`R5`) with atomic seat restoration.
- **Responsive Frontend SPA:** Built with React, Vite, Tailwind CSS, React Router, accessible dialogs, toast notifications, and role-aware navigation.

---

## 2. Tech Stack & Architecture

| Layer | Technology |
| --- | --- |
| Backend | Node.js, TypeScript, Express, Zod, Helmet, CORS, `express-rate-limit` |
| Database & ORM | File-based SQLite (`file:./dev.db`) + Prisma |
| Auth | `jsonwebtoken` + `bcrypt` |
| Backend Testing | Vitest + Supertest + `@vitest/coverage-v8` |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, React Router, Lucide Icons |
| Frontend Testing | Vitest + React Testing Library + MSW + Playwright (E2E) |

### Architecture Summary

```text
HTTP Request
   │
   ▼
Routes & Middleware (authenticate, requireRole, validate, rateLimiter)
   │
   ▼
Controllers (HTTP request/response mapping only)
   │
   ▼
Services (AuthService, EventService, BookingService — pure use cases & business rules)
   │
   ▼
Repositories & TransactionRunner (Prisma + atomic conditional SQLite updates)
```

---

## 3. Local Setup

### Prerequisites

- **Node.js** v20+ (verified on v22.17.0) and **npm** v10+

### Quick Start (Both Apps Together)

1. Install dependencies for both backend and frontend:
   ```bash
   npm run install:all
   ```
2. Configure backend environment variables:
   ```bash
   cp .env.example backend/.env
   ```
3. Run database migrations and seed demo data:
   ```bash
   cd backend
   npx prisma migrate dev
   npx prisma db seed
   cd ..
   ```
4. Start both backend (`http://localhost:3000`) and frontend (`http://localhost:5173`):
   ```bash
   npm run dev
   ```

### Individual App Setup

- **Backend only:**
  ```bash
  cd backend
  npm install
  npx prisma migrate dev
  npx prisma db seed
  npm run dev
  ```
- **Frontend only:**
  ```bash
  cd frontend
  npm install
  npm run dev
  ```

### Seeded Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| `ADMIN` | `admin@eventbooking.local` | `AdminPassword123!` |
| `USER` | `alice@eventbooking.local` | `UserPassword123!` |
| `USER` | `bob@eventbooking.local` | `UserPassword123!` |

---

## 4. API Summary

Full endpoint specifications, request/response schemas, and error codes are documented in [docs/api.md](docs/api.md).

| Method & Path | Access | Purpose |
| --- | --- | --- |
| `GET /health` | Public | Health check |
| `POST /api/auth/register` | Public | Register a `USER` account |
| `POST /api/auth/login` | Public | Authenticate and receive JWT |
| `GET /api/events` | Auth | List upcoming events sorted by date |
| `GET /api/events/search` | Auth | Filter upcoming events (`name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`) |
| `POST /api/events` | Admin | Create an event |
| `PUT /api/events/:id` | Admin | Update event fields (excluding `seatsAvailable`) |
| `DELETE /api/events/:id` | Admin | Delete event (409 if confirmed bookings exist) |
| `POST /api/events/:id/add-seats` | Admin | Increment `seatsAvailable` |
| `POST /api/events/:id/book` | Auth | Book tickets atomically |
| `GET /api/bookings/me` | Auth | List caller's bookings (newest first) |
| `POST /api/bookings/:id/cancel` | Owner | Cancel confirmed booking before event start |

---

## 5. Running Tests & Test Report

### Commands

```bash
# Backend
cd backend
npm test
npm run test:coverage
npm run lint
npm run typecheck

# Frontend
cd frontend
npm test
npm run test:coverage
npm run lint
npm run typecheck
npm run build

# End-to-End Smoke Test (from repo root)
npm run test:e2e
```

### Latest Test & Coverage Summary

- **Backend** ([full report](docs/test-report/backend/README.md)):
  - **29 test files, 108 tests passed** (unit, integration, and 20-way parallel concurrency test).
  - **Coverage:** `94.24%` Statements / Lines, `93.12%` Branches, `96.11%` Functions (`100%` lines & branches on `src/domain` and `src/services`).
- **Frontend** ([full report](docs/test-report/frontend/README.md)):
  - **14 test files, 48 tests passed** (React Testing Library + MSW).
  - **Coverage:** `92.55%` Statements / Lines, `88.65%` Branches, `84.76%` Functions.
- **E2E Smoke Flow (Playwright):**
  - **1 test passed** (`e2e/booking.spec.ts`): register → login → search → book → view in My Bookings → cancel against the live backend & SQLite DB.

---

## 6. Screenshots

| Login | Events Dashboard |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Search & Filter | Booking Dialog |
| --- | --- |
| ![Search](docs/screenshots/search.png) | ![Book Dialog](docs/screenshots/book-dialog.png) |

| My Bookings | Mobile View (360px) |
| --- | --- |
| ![My Bookings](docs/screenshots/my-bookings.png) | ![Mobile Dashboard](docs/screenshots/mobile-dashboard.png) |

| Admin — Manage Events | Admin — Create Event |
| --- | --- |
| ![Admin Events](docs/screenshots/admin-events.png) | ![Admin Create Event](docs/screenshots/admin-create-event.png) |

---

## 7. Live Deployment

Not deployed (local setup verified via `npm run dev` and Playwright E2E smoke test).

---

## 8. My AI Usage

### Tools Used

- **Gemini (Antigravity CLI / Gemini models)** — used as a TDD pair-programming assistant across Phases 0–8, attributed via `Co-authored-by: Gemini <gemini@users.noreply.github.com>` on AI-assisted commits.

### How AI Was Used (Concrete Examples)

1. **Test-First Drafting (RED):**
   - Drafted unit tests for domain rules (`backend/tests/unit/booking-rules.test.ts`), service boundaries (`AuthService`, `EventService`, `BookingService`), and API integration tests (`Supertest` against SQLite).
   - Drafted React Testing Library + MSW component tests (`frontend/src/components/BookDialog.test.tsx`, `SearchBar.test.tsx`, `MyBookings.test.tsx`, `AdminEvents.test.tsx`).
2. **Minimal Implementation & Refactoring (GREEN / REFACTOR):**
   - Implemented layered services, Zod schemas, Prisma repositories, and `PrismaTransactionRunner` (`backend/src/repositories/transaction-runner.ts`) to satisfy each failing test without over-building.
   - Extracted shared helpers and deduplicated form/API logic in both backend and frontend refactor commits.
3. **E2E Verification & Documentation:**
   - Generated the Playwright E2E smoke test (`e2e/booking.spec.ts`), automated screenshot capture, and test report summaries.

### Verification & Human Oversight

- Every AI-generated test and implementation slice was verified by running `vitest`, `eslint`, and `tsc --noEmit` locally before committing.
- **Issues caught and resolved during pairing:**
  - **SQLite write contention (`R7`):** Under 20 parallel booking requests, SQLite raised transient lock errors; this was diagnosed and resolved in `PrismaTransactionRunner` with in-process write serialization and retry handling while preserving atomic conditional SQL updates.
  - **Cross-process dev runner on Windows:** `scripts/dev.mjs` initially inherited `stdin` for both child processes, causing Vite to stall; switching to `stdio: ['ignore', 'pipe', 'pipe']` resolved simultaneous startup.
  - **Default port alignment:** Aligned `backend/src/server.ts` and `.env.example` default `PORT` (`3000`) with `frontend/src/api/client.ts` (`http://localhost:3000/api`).
- Unedited AI session exports are preserved in [`prompts/`](prompts/README.md).

---

## 9. Design Decisions & Known Limitations

Full architectural and domain decisions are recorded in [docs/decisions.md](docs/decisions.md).

### Key Limitations

- **Single-process SQLite concurrency:** SQLite write transactions are serialized in-process via `PrismaTransactionRunner` with transient lock retries; scaling to multiple backend instances would require switching `DATABASE_URL` to PostgreSQL.
- **Client token storage:** JWTs are stored in `localStorage` for simplicity in this SPA; production deployments with higher XSS sensitivity should migrate to `HttpOnly` cookies.
- **No payment gateway:** Ticket booking calculates and snapshots `totalPrice` without integrating an external payment processor.
