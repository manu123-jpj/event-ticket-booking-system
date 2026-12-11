# Session 02 — Authentication & Role-Based Access Control (TDD Red Phase)

## Full Unedited Conversation History

### User (Turn 1)

I'm building a full-stack Event Ticket Booking System using Node.js, TypeScript, Express, Prisma (with SQLite for local dev so it's a real file-based database), Jest + Supertest for TDD, and React + Tailwind CSS for the frontend.

Before writing any business features, help me set up a clean, modular backend project structure following SOLID principles (separating routes, controllers, services, repositories, middlewares, and custom errors, plus separating app.ts from server.ts so Supertest can test the Express app cleanly).

Please provide:
1. The exact folder layout and package.json setup with TypeScript and Jest configured.
2. A Prisma schema (`schema.prisma`) with `User` (supporting USER and ADMIN roles), `Event` (with unique `eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`, `seatsAvailable`, and appropriate search indexes), and `Booking` (storing `userId`, `eventId`, `tickets`, `totalPrice` locked at booking time, `status` for confirmed/cancelled, and `bookedAt`).
3. A minimal Express `app.ts` with a `/health` endpoint and `server.ts`, plus a GitHub Actions CI workflow (`.github/workflows/ci.yml`) that runs Prisma migrations and the Jest test suite on every push.

---

### Assistant (Turn 1)

Your modular backend foundation is set up and verified, with separated `routes`, `controllers`, `services`, `repositories`, `middlewares`, and `errors` layers, `server/app.ts` decoupled from `server.ts` for Supertest, and `package.json` configured with TypeScript, Jest, and Prisma scripts.

The Prisma SQLite schema (`User` with `USER`/`ADMIN` roles, `Event` with unique `eventCode` and search indexes, and `Booking` with price lock, `CONFIRMED`/`CANCELLED` status, and `bookedAt`) has been migrated, the `/health` endpoint and Supertest suite pass, and the GitHub Actions CI workflow is configured to run migrations, typechecks, tests, and builds on every push.

Key safeguards verified:
- Database connection settings live in environment configuration (`DATABASE_URL` in `.env.example`) with no hardcoded credentials.
- Database health queries use Prisma's parameterized query APIs, and `x-powered-by` is disabled with bounded JSON request parsing.
- Centralized error handling returns consistent JSON responses without exposing internal stack traces.

---

### User (Turn 2)

Great, Phase 1 is committed. Now let's build Phase 2 (Authentication & Role-Based Access Control) using strict Test-Driven Development (Red-Green-Refactor).

First, ensure a `prompts/` folder exists at the root of the repository, and save/append this exact prompt (and our full unedited conversation history so far—do NOT summarize or edit any part of it) into `prompts/session-02-auth.md` so our AI usage log stays completely accurate and raw.

Second, before writing any implementation code for auth, write ONLY the failing tests first (the RED phase) covering:
1. `POST /api/auth/register`:
   - Registers a new user (hashing the password, never returning the password in the response) and returns 201 with user details and a JWT token.
   - Supports registering with a role (`USER` by default, or `ADMIN` when specified) and rejects invalid roles or missing/invalid email/password fields with 400.
   - Rejects duplicate email registration with 409 Conflict.
2. `POST /api/auth/login`:
   - Authenticates valid credentials and returns 200 with a JWT token.
   - Rejects wrong password or non-existent email with 401 Unauthorized.
3. Auth & Admin Middlewares:
   - Rejects requests without a valid `Bearer <token>` header with 401 Unauthorized.
   - Rejects non-admin (`USER`) tokens on admin-only routes with 403 Forbidden, while allowing `ADMIN` tokens.

Give me only the test files (plus the updated `prompts/session-02-auth.md` file) right now so I can run `npm test`, verify the tests fail (Red), and make my failing-test Git commit before implementing the auth code.

---

### Assistant (Turn 2)

Created `prompts/session-02-auth.md` with the full unedited conversation history and added the TDD Red-phase test suites in `tests/auth.test.ts` and `tests/auth.middleware.test.ts` without modifying any implementation files.

Running `npm test` confirms the Red phase: `tests/health.test.ts` passes (4/4), `tests/auth.test.ts` fails with 404 on the unimplemented `/api/auth/register` and `/api/auth/login` endpoints (8/8), and `tests/auth.middleware.test.ts` fails because `server/middlewares/auth.middleware.ts` does not exist yet. Once you commit the failing tests, let me know when to proceed with the Green phase implementation.

---

### User (Turn 3)

Before I commit and push my failing auth tests (Red phase), help me do two quick hygiene checks:

1. Append this exact prompt and your complete, unedited response verbatim (do NOT summarize or edit any part of it) to `prompts/session-02-auth.md` inside the root `prompts/` folder.

2. Clean up the repository so it looks completely human-crafted and contains zero AI/IDE scratchpad artifacts:
   - Remove any hidden agent/IDE config folders or AI summary files if present (such as `.gemini/`, `.idx/`, `.cursor/`, `.claude/`, `.windsurf/`, `GEMINI.md`, `PLAN.md`, `TODO.md`, `WALKTHROUGH.md`, or stray generated `.d.ts` files).
   - Ensure `.gitignore` properly ignores `node_modules/`, `.env`, `*.db`, `*.db-journal`, and `dist/`, while keeping `.env.example` and `prompts/` tracked.
   - Verify our SQLite database setup (`DATABASE_URL` in `.env` and `.env.example`, `prisma/schema.prisma`, and ensuring a separate test DB URL is used during `npm test` so tests never wipe or pollute local dev data).

Do NOT implement the auth endpoints yet—keep the failing tests in the Red state so I can push this clean Red commit first.

---

### Assistant (Turn 3)

Repository hygiene checks are complete and the auth test suite remains in the Red state ready for your commit:
- Verified no hidden agent/IDE folders (`.gemini/`, `.idx/`, `.cursor/`, `.claude/`, `.windsurf/`), AI summary markdown files, or stray `.d.ts` files exist in the repository.
- Updated `.gitignore` to globally ignore `*.db`, `*.db-journal`, `*.db-shm`, and `*.db-wal` alongside `node_modules/`, `.env*`, and `dist/`, while keeping `.env.example` and `prompts/` tracked.
- Added `.env` (`DATABASE_URL="file:./dev.db"`) for local development and isolated `npm test` to migrate and run against `DATABASE_URL=file:./test.db` (via `package.json` and `tests/jest.env.ts`) so tests never touch `dev.db`.
- Appended Turn 2 and Turn 3 verbatim to `prompts/session-02-auth.md`.
