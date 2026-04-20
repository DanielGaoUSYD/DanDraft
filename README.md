# cas-replacement

Experimental rebuild of the CAS platform. This repository is the **initial bootstrap** of the full stack: a shared, working baseline for frontend and backend teams to extend.

On top of that baseline, `main` currently includes:

- A **public-facing project proposal flow**: visitors can submit a proposal without an account; data is stored for later review.
- **Backend authentication**: `POST /api/auth/login` issues a JWT and role-based `redirectPath` (see [`backend/src/auth/`](backend/src/auth/)), backed by [`users`](backend/src/users/) in MongoDB.
- **Frontend route shells** for multiple roles (`/admin`, `/sponsor`, `/instructor`, `/student`), plus `/login`, `/get-started`, and the public proposal pages. Most dashboards are placeholders; the proposal path and health checks are the best-defined flows.

## Stack

- **Frontend**: Next.js (App Router) + React + TypeScript + Tailwind CSS — route structure is migration-friendly; teams can evolve [`frontend/app/`](frontend/app/) and related folders.
- **Backend**: NestJS (TypeScript), REST API under `/api`, MongoDB via Mongoose (`/api/health`, `/api/proposals`, `/api/auth/login`).
- **Database**: MongoDB Atlas (connection string via `MONGO_URI`).
- **Containerisation**: Docker + Docker Compose.
- **Tests**: Playwright smoke test (frontend root + `/api/health` Mongo status).
- **CI**: GitHub Actions — backend and frontend lint + build; backend `npm test` (with `--passWithNoTests` when no tests exist); Playwright smoke against the compose stack.
- **Hosting**: Azure Container Apps — **deferred**. See [`docs/DEPLOY_AZURE.md`](docs/DEPLOY_AZURE.md).

## Repository layout

```
.
|-- frontend/                 Next.js + TS + Tailwind (landing, get-started, login, role shells, public proposal)
|-- backend/                  NestJS + Mongoose + health + proposals + auth (JWT) + users
|-- docker-compose.yml        backend + frontend for local dev (DB is Atlas)
|-- .env.example              copy to .env; see Environment variables
|-- .github/workflows/ci.yml  lint + build + backend tests + Playwright smoke
`-- docs/
    |-- LOCAL.md              detailed local-dev guide
    `-- DEPLOY_AZURE.md       deferred work + direction
```

## Environment variables

Copy [`.env.example`](.env.example) to `.env` and adjust:

| Variable | Purpose |
|----------|---------|
| `MONGO_URI` | **Required.** Atlas `mongodb+srv://...` including DB name (e.g. `/cas?...`). |
| `NEXT_PUBLIC_API_BASE_URL` | Browser-facing API base (default `http://localhost:3000/api` for local compose). |
| `FRONTEND_PORT` / `BACKEND_PORT` | Host port mappings for Docker Compose (defaults 5173 / 3000). |
| `JWT_SECRET` | **Required in production** for signing tokens. Development may use a dev fallback — see [`AuthModule`](backend/src/auth/auth.module.ts). |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`). |

## Quick start (local)

Prerequisites:

- Docker Desktop (or Docker Engine + Compose v2).
- A MongoDB Atlas cluster you can reach from your machine, with a DB user and a Network Access entry that allows your current IP.

Each app ships with a committed [`frontend/package-lock.json`](frontend/package-lock.json) and [`backend/package-lock.json`](backend/package-lock.json) so Docker images can run `npm ci` reproducibly. If you add or bump dependencies, run `npm install` in that folder and commit the updated lockfile.

```bash
cp .env.example .env
# edit .env and paste your Atlas connection string into MONGO_URI
docker compose up --build
```

Then:

- Frontend home: <http://localhost:5173> — CAP landing page with **Get Started**.
- **Get Started** (`/get-started`): choose visitor proposal → `/public_facing_page`, or login → `/login`.
- Public-facing proposal page: <http://localhost:5173/public_facing_page>
- Backend root: <http://localhost:3000/api> — returns service metadata.
- Backend health: <http://localhost:3000/api/health> — returns `{ "status": "ok", "info": { "mongo": { "status": "up" } } }` (shape may vary slightly) once the backend can reach Atlas. This is the proof that the backend is linked to the database.
- **Auth**: `POST http://localhost:3000/api/auth/login` — JSON body `{ "email", "password" }`; returns JWT, user, and `redirectPath` by role. The login page UI is not yet wired to this endpoint (demo navigation may bypass the API).
- **Proposals**: `POST http://localhost:3000/api/proposals`

Stop with `Ctrl+C`, or `docker compose down` to remove containers. Atlas data lives in the cloud, so there is no local volume to wipe.

For a more detailed walkthrough including running services outside Docker, see [`docs/LOCAL.md`](docs/LOCAL.md).

## API and data (quick reference)

| Endpoint | Notes |
|----------|--------|
| `GET /api/health` | Mongo connectivity |
| `POST /api/auth/login` | Email/password → JWT + `redirectPath` (roles in [`user-role.enum.ts`](backend/src/roles/user-role.enum.ts)) |
| `POST /api/proposals` | Anonymous proposal submit |

MongoDB (Atlas; database name comes from your URI, typically `cas`):

- Collection **`proposal_waiting`** — public proposal submissions.
- Collection **`users`** — login accounts ([`user.schema.ts`](backend/src/users/schemas/user.schema.ts)); separate from proposals.

## Public-facing proposal flow

### What this page does

The public-facing page allows a user who does **not** have an account yet to submit a project proposal into the system. The intended flow is:

1. User opens the landing page at `/` and chooses **Get Started**
2. On `/get-started`, the user either goes to `/public_facing_page` (visitor) or `/login` (account holder)
3. User fills in the proposal form and submits it
4. The backend stores the proposal with status `pending`
5. Later, an admin reviews the proposal and, if approved, can invite the person to register as a sponsor

### Frontend files

- Landing page: [`frontend/app/page.tsx`](frontend/app/page.tsx)
- Get started hub: [`frontend/app/get-started/page.tsx`](frontend/app/get-started/page.tsx)
- Login page (UI shell; not necessarily wired to the auth API): [`frontend/app/login/page.tsx`](frontend/app/login/page.tsx)
- Public-facing proposal page: [`frontend/app/public_facing_page/page.tsx`](frontend/app/public_facing_page/page.tsx)
- Proposal form component: [`frontend/app/public_facing_page/public-facing-page-form.tsx`](frontend/app/public_facing_page/public-facing-page-form.tsx)

Role dashboard shells live under `frontend/app/admin/`, `sponsor/`, `instructor/`, and `student/` — mostly placeholders for upcoming features.

### Backend files

- Proposal controller: [`backend/src/proposals/proposals.controller.ts`](backend/src/proposals/proposals.controller.ts)
- Proposal service: [`backend/src/proposals/proposals.service.ts`](backend/src/proposals/proposals.service.ts)
- Proposal schema: [`backend/src/proposals/schemas/proposal.schema.ts`](backend/src/proposals/schemas/proposal.schema.ts)
- Auth controller: [`backend/src/auth/auth.controller.ts`](backend/src/auth/auth.controller.ts)
- Auth service: [`backend/src/auth/auth.service.ts`](backend/src/auth/auth.service.ts)
- User schema: [`backend/src/users/schemas/user.schema.ts`](backend/src/users/schemas/user.schema.ts)

### Where submitted data is stored

Submitted form data is stored in MongoDB Atlas in:

- Database: `cas`
- Collection: `proposal_waiting`

The stored fields are:

- `title`
- `description`
- `contactName`
- `contactEmail`
- `organizationName`
- `expectedBudget`
- `timeline`
- `additionalNotes`
- `status`
- `submittedAt`
- `reviewedAt`
- `reviewedBy`
- `adminNote`

### Admin follow-up

There are **admin UI routes** under [`frontend/app/admin/`](frontend/app/admin/) (projects, user management, and similar) as shells or early layouts; they are **not** wired end-to-end to proposal review, listing, or approval APIs.

For the next stage, build on the existing proposal and auth modules and add, for example:

- `GET /api/proposals` to list submitted proposals
- `PATCH /api/proposals/:id/approve` to approve a proposal
- `PATCH /api/proposals/:id/reject` to reject a proposal
- Full integration of the login page with `POST /api/auth/login` and any protected admin routes

The current submission endpoint already exists here:

- `POST /api/proposals`

## Running tests

The Playwright smoke test lives in [`frontend/tests/smoke.spec.ts`](frontend/tests/smoke.spec.ts). Against a running compose stack:

```bash
cd frontend
npm install
npm run test:e2e:install   # one-time: downloads Chromium
npm run test:e2e
```

CI runs the same checks on every push and PR against `main`: backend and frontend lint + build, backend unit test job, then Playwright against the compose stack.

## Deploy to the web

Deferred for this bootstrap. The agreed direction is Azure Container Apps; see [`docs/DEPLOY_AZURE.md`](docs/DEPLOY_AZURE.md) for the outstanding work and the choices still to make (most importantly, the production MongoDB provider).

## Branching

The initial working stack lives on `main`. Both teams should branch off `main` (e.g. `feature/frontend-shell`, `feature/backend-auth`) and open PRs targeting `main`. CI must pass before merge.
