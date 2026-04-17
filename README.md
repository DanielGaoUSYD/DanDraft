# cas-replacement

Experimental rebuild of the CAS platform. This repository is the **initial bootstrap** of the full stack: it is intentionally minimal and exists so both the frontend and backend teams can branch off a shared, working baseline.

## Stack

- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS &mdash; intentionally left as a migration-ready shell. The other team can drop their existing app-router frontend into [`frontend/app/`](frontend/app/) and related folders.
- **Backend**: NestJS (TypeScript), REST API under `/api`, connected to MongoDB via Mongoose.
- **Database**: MongoDB 7 (containerised locally).
- **Containerisation**: Docker + Docker Compose.
- **Tests**: Playwright smoke test (loads frontend, checks `/api/health` reports Mongo up).
- **CI**: GitHub Actions (lint, build, Playwright smoke against the compose stack).
- **Hosting**: Azure Container Apps &mdash; **deferred**. See [`docs/DEPLOY_AZURE.md`](docs/DEPLOY_AZURE.md).

## Repository layout

```
.
|-- frontend/                 Next.js + TS + Tailwind (migration-ready shell)
|-- backend/                  NestJS + Mongoose + /api/health
|-- docker-compose.yml        mongo + backend + frontend for local dev
|-- .env.example              copy to .env to override defaults
|-- .github/workflows/ci.yml  lint + build + Playwright smoke
`-- docs/
    |-- LOCAL.md              detailed local-dev guide
    `-- DEPLOY_AZURE.md       deferred work + direction
```

## Quick start (local)

Prerequisites: Docker Desktop (or Docker Engine + Compose v2).

Each app ships with a committed [`frontend/package-lock.json`](frontend/package-lock.json) and [`backend/package-lock.json`](backend/package-lock.json) so Docker images can run `npm ci` reproducibly. If you add or bump dependencies, run `npm install` in that folder and commit the updated lockfile.

```bash
cp .env.example .env
docker compose up --build
```

Then:

- Frontend: <http://localhost:5173> &mdash; default Next.js + Tailwind placeholder page.
- Backend root: <http://localhost:3000/api> &mdash; returns service metadata.
- Backend health: <http://localhost:3000/api/health> &mdash; returns `{ "status": "ok", "info": { "mongo": { "status": "up" } } }` once Mongo is reachable. This is the proof that the backend is linked to the (empty) database.

Stop with `Ctrl+C`, or `docker compose down` to remove containers (`-v` to also wipe the Mongo volume).

For a more detailed walkthrough including running services outside Docker, see [`docs/LOCAL.md`](docs/LOCAL.md).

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
