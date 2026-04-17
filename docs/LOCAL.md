# Local development

Two supported workflows: **all-in-Docker** (recommended, matches CI) and **native Node** (faster iteration once you have tooling installed).

## Prerequisites

- Docker Desktop 4.x or Docker Engine 24+ with Compose v2 (`docker compose` subcommand)
- For native mode: Node.js 20.x and a local MongoDB 7 (or point `MONGO_URI` at the Mongo container)

## 1. All-in-Docker (recommended)

```bash
cp .env.example .env     # optional: change ports
docker compose up --build
```

Services:

| Service  | URL                                | Notes                                   |
|----------|------------------------------------|-----------------------------------------|
| frontend | http://localhost:5173              | Next.js dev server (App Router)         |
| backend  | http://localhost:3000/api          | NestJS, global prefix `/api`            |
| health   | http://localhost:3000/api/health   | Mongo ping check via `@nestjs/terminus` |
| mongo    | mongodb://localhost:27017/cas      | Empty DB `cas` on first write           |

Frontend `app/`, `components/`, `hooks/`, `lib/`, `types/`, `styles/`, and `public/` are bind-mounted, so edits hot-reload. If you change `package.json` or add a dependency, rebuild with `docker compose up --build`.

Common commands:

```bash
docker compose logs -f backend       # tail backend logs
docker compose exec mongo mongosh    # open a mongo shell
docker compose down                  # stop and remove containers
docker compose down -v               # also wipe the Mongo volume
```

## 2. Native Node (no Docker for app code)

Start only Mongo in a container:

```bash
docker compose up -d mongo
```

Backend:

```bash
cd backend
npm install
MONGO_URI=mongodb://localhost:27017/cas npm run start:dev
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

- **`backend` exits with `MongooseServerSelectionError`**: Mongo is not ready yet. Compose has a healthcheck + `depends_on: condition: service_healthy`, so this usually self-resolves within a few seconds. If it persists, check `docker compose logs mongo`.
- **Port already in use**: edit `.env` to change `FRONTEND_PORT` / `BACKEND_PORT` / `MONGO_PORT`.
- **HMR not working on frontend**: some hosts (Windows/WSL) need `CHOKIDAR_USEPOLLING=true`; add it to the `frontend` service `environment:` block in `docker-compose.yml` if needed.
