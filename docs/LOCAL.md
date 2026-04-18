# Local development

Two supported workflows: **all-in-Docker** (recommended, matches CI) and **native Node** (faster iteration once you have tooling installed). In both cases the database is **MongoDB Atlas**; there is no local Mongo container.

## Prerequisites

- Docker Desktop 4.x or Docker Engine 24+ with Compose v2 (`docker compose` subcommand)
- For native mode: Node.js 20.x
- A MongoDB Atlas cluster with:
  - a DB user with `readWrite` on the target DB (default name: `cas`)
  - a Network Access entry allowing your current IP
  - the `mongodb+srv://...` connection string from **Atlas -> Clusters -> Connect -> Drivers**

Put the connection string in a local `.env` at the repo root (gitignored):

```bash
cp .env.example .env
# edit .env: paste the full mongodb+srv URI into MONGO_URI
```

## 1. All-in-Docker (recommended)

```bash
docker compose up --build
```

Services:

| Service  | URL                                | Notes                                   |
|----------|------------------------------------|-----------------------------------------|
| frontend | http://localhost:5173              | Next.js dev server (App Router)         |
| backend  | http://localhost:3000/api          | NestJS, global prefix `/api`            |
| health   | http://localhost:3000/api/health   | Atlas ping via `@nestjs/terminus`       |

Frontend `app/`, `components/`, `hooks/`, `lib/`, `types/`, `styles/`, and `public/` are bind-mounted, so edits hot-reload. If you change `package.json` or add a dependency, rebuild with `docker compose up --build`.

Common commands:

```bash
docker compose logs -f backend       # tail backend logs
docker compose down                  # stop and remove containers
```

## 2. Native Node (no Docker for app code)

Backend:

```bash
cd backend
npm install
MONGO_URI='mongodb+srv://<user>:<password>@<cluster>.mongodb.net/cas?retryWrites=true&w=majority' \
  npm run start:dev
# listens on :3000, routes under /api
```

Frontend:

```bash
cd frontend
npm install
npm run dev
# Next.js dev server on :5173
```

## Running the Playwright smoke test

With the stack running (either workflow above):

```bash
cd frontend
npm install
npm run test:e2e:install   # one-time: downloads Chromium
npm run test:e2e
```

Override targets when running against a non-default host:

```bash
FRONTEND_URL=http://localhost:5173 \
BACKEND_URL=http://localhost:3000 \
npm run test:e2e
```

The HTML report is written to `frontend/playwright-report/`.

## Troubleshooting

- **`backend` exits with `MongooseServerSelectionError` / `querySrv ENOTFOUND`**: the backend cannot reach Atlas. Check, in order:
  1. `MONGO_URI` is actually set in `.env` (and for native mode, exported into the shell).
  2. The IP you are connecting from is in Atlas **Network Access**. If you are on a new network or VPN, add the current IP.
  3. The DB user/password in the URI is correct and the user has access to the DB named in the URI path.
- **Backend logs `MONGO_URI is not set`**: `.env` is missing or the value is empty. Copy from `.env.example` and fill it in; compose loads the repo-root `.env` automatically.
- **Port already in use**: edit `.env` to change `FRONTEND_PORT` / `BACKEND_PORT`.
- **HMR not working on frontend**: some hosts (Windows/WSL) need `CHOKIDAR_USEPOLLING=true`; add it to the `frontend` service `environment:` block in `docker-compose.yml` if needed.
