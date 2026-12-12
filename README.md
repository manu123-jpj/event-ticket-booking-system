# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking application (*"Curated Live Experiences, Instant Seat Lock"*) built with Node.js, Express, TypeScript, Prisma ORM (SQLite), Jest + Supertest, and React + Tailwind CSS.

---

## Core Features

- **Role-Based Authentication (`USER` & `ADMIN`):**
  - Password hashing with `bcryptjs` and stateless JWT Bearer authentication (`POST /api/auth/register`, `POST /api/auth/login`).
  - Route-level authentication (`authenticate`) and role authorization (`requireAdmin` / `requireRole`) middlewares returning consistent `401` and `403` JSON error responses.
- **Event Management & Multi-Criteria Search:**
  - Admin-only event creation, editing, seat capacity expansion, and deletion with unique `eventCode` enforcement (`409 Conflict` on duplicates).
  - Chronological upcoming event listing (`dateTime > now`) and multi-criteria search filtering by partial/case-insensitive `name` and `venue`, case-insensitive `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
- **Atomic Ticket Booking & Cancellation:**
  - Transactional booking (`prisma.$transaction`) that validates positive whole-integer ticket counts, verifies future event dates and remaining capacity, atomically decrements `seatsAvailable`, and locks `totalPrice = ticketPrice * tickets` at purchase time.
  - User-scoped booking history (`GET /api/bookings/me`) and ownership-checked cancellation (`POST /api/bookings/:id/cancel`) that prevents double cancellations or cancelling started events while atomically restoring seats.
- **StagePass React + Tailwind CSS Frontend:**
  - Login / Register screen with 1-click Demo User and Demo Admin fills and `localStorage` JWT persistence (auto sign-out on `401`).
  - Personalized Hero Banner with live **Next Event Countdown** for upcoming confirmed bookings.
  - One-click category filter pills, expandable date/price search filters, and event cards with seat-availability progress bars.
  - Booking modal with ticket stepper and live locked total calculation.
  - **My Bookings** view with printable **Digital E-Ticket Boarding Pass** modal and inline cancellation confirmation.
  - **Admin Panel** (visible to `ADMIN` users only) for creating events, editing details, adding seats, and deleting events.

---

## Human-Led Engineering, Strict TDD & Responsible AI Workflow

- **Layered SOLID Backend Architecture:**
  - Designed with strict separation across `routes -> controllers -> services -> repositories -> Prisma`, centralized custom errors (`server/errors/app.error.ts`), and `server/app.ts` decoupled from `server.ts` so Supertest exercises the Express app without binding network ports.
  - Every REST endpoint, database constraint, and UI flow was manually verified alongside automated tests and CI pipeline checks.
- **Strict Red-Green-Refactor TDD:**
  - All **41 tests across 5 suites** (`tests/health.test.ts`, `tests/auth.test.ts`, `tests/auth.middleware.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`) were written and committed in a failing **Red** state prior to writing implementation code (`Green`), executing against an isolated `prisma/test.db` so test runs never pollute local `prisma/dev.db`.
- **Responsible AI Usage:**
  - Built transparently with Gemini and Google AI Studio under human architectural direction and code review, with granular Git commits, `Co-authored-by` trailers, and raw unedited session logs archived in `prompts/build-prompts.txt` and `prompts/planning-notes.txt`.

---

## Tech Stack

- **Backend:** Node.js 22, Express, TypeScript, Prisma ORM, SQLite, `bcryptjs`, `jsonwebtoken`
- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, `lucide-react`
- **Testing & CI:** Jest, Supertest, `esbuild` Jest transformer, GitHub Actions (`.github/workflows/ci.yml`)

---

## Project Structure

```text
├── .github/workflows/ci.yml       # GitHub Actions CI (migrations, typecheck, Jest, Vite build)
├── prisma/
│   ├── migrations/                # SQLite Prisma migrations
│   ├── schema.prisma              # User, Event, Booking models + search indexes
│   └── seed.ts                    # Idempotent demo users & 6 upcoming events seed
├── prompts/                       # Unedited AI session & prompt logs (build-prompts.txt, planning-notes.txt)
├── server/
│   ├── config/                    # Environment & singleton Prisma client
│   ├── controllers/               # HTTP request/response handlers
│   ├── errors/                    # AppError hierarchy (400, 401, 403, 404, 409)
│   ├── middlewares/               # Auth, RBAC, 404, and centralized error middleware
│   ├── repositories/              # Repository interfaces & Prisma implementations
│   ├── routes/                    # Modular Express routers
│   ├── services/                  # Business logic & atomic Prisma transactions
│   └── app.ts                     # Pure Express app factory (Supertest-ready)
├── src/                           # React + Tailwind CSS SPA
├── tests/                         # Jest + Supertest TDD suites
└── server.ts                      # HTTP entry point (Express + Vite dev / static dist)
```

---

## Quick Setup & Run Guide

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` (already ignored by git) and set your values:
   ```env
   DATABASE_URL="file:./dev.db"
   PORT=3000
   JWT_SECRET="replace-with-a-strong-random-secret"
   ```

3. **Run Prisma migrations & seed the database:**
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. **Start the full-stack development server (port 3000):**
   ```bash
   npm run dev
   ```

---

## Demo Accounts

Provisioned idempotently by `prisma/seed.ts` (and available via the 1-click fill buttons on the Login screen):

| Role | Email | Password |
| :--- | :--- | :--- |
| `ADMIN` | `admin@eventhub.com` | `Admin123!` |
| `USER` | `user@eventhub.com` | `User123!` |

---

## Verification Commands

```bash
# Run Prisma migrations on isolated test.db and execute all 41 Jest + Supertest tests
npm test

# Typecheck both backend and frontend with TypeScript
npm run typecheck

# Build production frontend bundle into dist/
npm run build
```

---

## REST API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Returns API and SQLite database connectivity status |
| `GET` | `/api/health` | Public | Alias for API and SQLite health status |
| `POST` | `/api/auth/register` | Public | Registers a `USER` or `ADMIN`, hashes password, returns user + JWT |
| `POST` | `/api/auth/login` | Public | Authenticates email/password and returns user + JWT |
| `GET` | `/api/events` | Authenticated | Lists upcoming events (`dateTime > now`) ordered chronologically |
| `GET` | `/api/events/search` | Authenticated | Filters events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Authenticated | Fetches a single event by ID |
| `POST` | `/api/events` | Admin (`ADMIN`) | Creates a new event with unique `eventCode` |
| `PUT` | `/api/events/:id` | Admin (`ADMIN`) | Updates an existing event while enforcing unique `eventCode` |
| `DELETE` | `/api/events/:id` | Admin (`ADMIN`) | Deletes an event by ID |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically books whole-number tickets, decrements seats, and locks `totalPrice` |
| `POST` | `/api/events/:id/add-seats` | Admin (`ADMIN`) | Atomically adds positive whole-number seats to an event |
| `GET` | `/api/bookings/me` | Authenticated | Returns the signed-in user's bookings with nested event details |
| `POST` | `/api/bookings/:id/cancel` | Authenticated (Owner) | Cancels a `CONFIRMED` booking before event start and restores seats |
