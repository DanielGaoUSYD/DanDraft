# cas-replacement

Experimental rebuild of the CAS platform. This repository is the **initial bootstrap** of the full stack: it is intentionally minimal and exists so both the frontend and backend teams can branch off a shared, working baseline.

This branch currently includes a first pass of a **public-facing project proposal flow**. A visitor can open a public page, submit a project proposal without registering, and the proposal is stored for later admin review.

## Stack

- **Frontend**: Next.js (App Router) +React+ TypeScript + Tailwind CSS &mdash; intentionally left as a migration-ready shell. The other team can drop their existing app-router frontend into [`frontend/app/`](frontend/app/) and related folders.
- **Backend**: NestJS (TypeScript), REST API under `/api`, connected to MongoDB via Mongoose.
- **Database**: MongoDB Atlas (managed cloud cluster; connection string supplied via `MONGO_URI`).
- **Containerisation**: Docker + Docker Compose.
- **Tests**: Playwright smoke test (loads frontend, checks `/api/health` reports Mongo up).
- **CI**: GitHub Actions (lint, build, Playwright smoke against the compose stack).
- **Hosting**: Azure Container Apps &mdash; **deferred**. See [`docs/DEPLOY_AZURE.md`](docs/DEPLOY_AZURE.md).

## Repository layout

```
.
|-- frontend/                 Next.js + TS + Tailwind (landing page + public proposal page)
|-- backend/                  NestJS + Mongoose + /api/health + /api/proposals
|-- docker-compose.yml        backend + frontend for local dev (DB is Atlas)
|-- .env.example              copy to .env and set MONGO_URI
|-- .github/workflows/ci.yml  lint + build + Playwright smoke
`-- docs/
    |-- LOCAL.md              detailed local-dev guide
    `-- DEPLOY_AZURE.md       deferred work + direction
```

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

- Frontend home: <http://localhost:5173> &mdash; placeholder landing page that can later be replaced by the real login screen.
- Public-facing proposal page: <http://localhost:5173/public_facing_page>
- Backend root: <http://localhost:3000/api> &mdash; returns service metadata.
- Backend health: <http://localhost:3000/api/health> &mdash; returns `{ "status": "ok", "info": { "mongo": { "status": "up" } } }` once the backend can reach Atlas. This is the proof that the backend is linked to the (empty) database.
- Proposal submit API: `POST http://localhost:3000/api/proposals`

Stop with `Ctrl+C`, or `docker compose down` to remove containers. Atlas data lives in the cloud, so there is no local volume to wipe.

For a more detailed walkthrough including running services outside Docker, see [`docs/LOCAL.md`](docs/LOCAL.md).

## Public-facing proposal flow

### What this page does

The public-facing page allows a user who does **not** have an account yet to submit a project proposal into the system. The intended flow is:

1. User opens the placeholder landing page at `/`
2. User clicks the button to go to `/public_facing_page`
3. User fills in the proposal form and submits it
4. The backend stores the proposal with status `pending`
5. Later, an admin reviews the proposal and, if approved, can invite the person to register as a sponsor

### Frontend files

- Landing page placeholder: [`frontend/app/page.tsx`](frontend/app/page.tsx)
- Public-facing proposal page: [`frontend/app/public_facing_page/page.tsx`](frontend/app/public_facing_page/page.tsx)
- Proposal form component: [`frontend/app/public_facing_page/public-facing-page-form.tsx`](frontend/app/public_facing_page/public-facing-page-form.tsx)

### Backend files

- Proposal controller: [`backend/src/proposals/proposals.controller.ts`](backend/src/proposals/proposals.controller.ts)
- Proposal service: [`backend/src/proposals/proposals.service.ts`](backend/src/proposals/proposals.service.ts)
- Proposal schema: [`backend/src/proposals/schemas/proposal.schema.ts`](backend/src/proposals/schemas/proposal.schema.ts)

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

The current branch only implements proposal submission. It does **not** yet include the admin review UI or admin approval endpoints.

For the next stage, the admin side should build on top of the existing proposal API module and add endpoints such as:

- `GET /api/proposals` to list submitted proposals
- `PATCH /api/proposals/:id/approve` to approve a proposal
- `PATCH /api/proposals/:id/reject` to reject a proposal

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

CI runs the same test on every push and PR against `main`.

## Deploy to the web

Deferred for this bootstrap. The agreed direction is Azure Container Apps; see [`docs/DEPLOY_AZURE.md`](docs/DEPLOY_AZURE.md) for the outstanding work and the choices still to make (most importantly, the production MongoDB provider).

## Branching

The initial working stack lives on `main`. Both teams should branch off `main` (e.g. `feature/frontend-shell`, `feature/backend-auth`) and open PRs targeting `main`. CI must pass before merge.
