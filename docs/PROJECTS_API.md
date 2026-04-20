# Project Proposals API contract

> Lives on the `project-submission-DanielGao` branch. All paths are prefixed with `/api`. JSON in / JSON out; timestamps are ISO strings.

## Authentication

- Authenticated requests must send `Authorization: Bearer <access_token>`. Tokens are minted by Haoyun's `POST /api/auth/login`.
- JWT payload: `{ sub, email, role }`, where `role ∈ admin | student | sponsor | instructor`.
- A "guest" is simply a request without a token. Only `POST /api/projects/guest-submissions` and `GET /api/projects/:id` are reachable without a token.

## Field reference (mirrors the Atlas 482 table)

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | Yes | Display name in directory |
| `degreeType` | `UNDERGRADUATE` \| `POSTGRADUATE` | Yes | |
| `background` | string (Markdown) | Yes | Project background |
| `objectives` | string (Markdown) | Yes | Project objectives |
| `successMeasures` | string (Markdown) | Yes | Success measures |
| `portfolio` | string | No | Free text, may be promoted to enum later |
| `category` | string | No | Free text |
| `criticality` | `Low` \| `Medium` \| `High` | No | Defaults to `Medium` |
| `reportingFrequency` / `meetingFrequency` | `Weekly` \| `Fortnightly` \| `Monthly` | No | Defaults to `Fortnightly` |
| `skillsRequired` | string[] | No | Tag list |
| `resourceAvailability` | string (Markdown) | No | |
| `budgetAllocation` | string | No | Sample data is descriptive |
| `governance` / `intellectualProperty` / `furtherInstructions` / `sponsorDetails` / `ipClauses` | string | No | |
| `sponsorVideoUrl` | string (URL) | No | |
| `external` / `correspondedResults` / `informedSponsor` / `taken` | boolean | No | Default false |
| `releaseState` | `Draft` \| `Final` | No | Defaults to `Draft`, admin only |
| `status` | `Green` \| `Amber` \| `Red` | No | Health indicator, default `Green`, admin only |
| `releaseWave` / `tranches` | string | No | Free text |
| `instructorNotes` | string | No | Writable only by instructor or admin; hidden from students |
| `lifecycleStatus` | enum | Auto | See state machine; admin and approval flows only |
| `votes.first/second/third` / `popularity` | number | Auto | Maintained by the votes endpoint |
| `projectNo` / `createdAt` / `updatedAt` / `createdBy` / `sponsor` / `guestContact` | Auto | | Maintained by the backend |

### Lifecycle state machine

```
draft                          -> submitted
pending_guest_review           -> pending_sponsor_confirmation | rejected
pending_sponsor_confirmation   -> submitted | rejected
submitted                      -> under_review | rejected
under_review                   -> approved | rejected
approved                       -> released
rejected                       -> (terminal)
released                       -> (terminal)
```

Guest submissions land in `pending_guest_review`. Admin then runs two steps:

1. `POST /api/projects/:id/approve-guest` -> `pending_sponsor_confirmation` (also fires the approval email).
2. `POST /api/projects/:id/sponsor-confirm` (with `sponsorId`) -> `submitted`.

## Endpoints

### POST `/api/projects/guest-submissions` (guest)

Body: every project field plus the required `contact` block.

```json
{
  "name": "Guest demo project",
  "degreeType": "POSTGRADUATE",
  "background": "## Background\n...",
  "objectives": "- Objective 1",
  "successMeasures": "**Measures**: ...",
  "category": "AI",
  "contact": {
    "name": "Jane Guest",
    "email": "jane.guest@example.com",
    "phone": "+61 4 0000 0000",
    "organization": "NGO Inc."
  }
}
```

`201` returns the created project with `lifecycleStatus = pending_guest_review` and `guestContact` saved.

### POST `/api/projects` (sponsor or admin)

- Sponsor: `sponsor` is auto-populated to the caller.
- Admin: may set `sponsorId` (Mongo id).
- New documents start in `lifecycleStatus = submitted`.

### GET `/api/projects` (signed in)

Query parameters:

| Name | Type | Notes |
| --- | --- | --- |
| `search` | string | Text index over `name`, `background`, `objectives` |
| `lifecycleStatus` | enum | Lifecycle filter |
| `releaseState` | `Draft` \| `Final` | |
| `portfolio` / `category` | string | Exact match |
| `degreeType` | enum | |
| `criticality` | enum | |
| `taken` / `external` | `'true'` \| `'false'` | |
| `mine` | `'true'` | Sponsor's own projects |
| `createdById` | string | Admin only, ignored otherwise |
| `page` / `pageSize` | number | Defaults `1` / `20`; `pageSize` capped at 100 |
| `sort` | string | Whitelist: `createdAt`, `popularity`, `projectNo`, `name`; prefix with `-` for descending |

Response:

```json
{
  "items": [ /* masked Project[] */ ],
  "total": 42,
  "page": 1,
  "pageSize": 20,
  "totalPages": 3
}
```

### GET `/api/projects/export` (signed in)

Same filter parameters as `GET /api/projects`. Additional optional `format` field; only `csv` is supported today. Up to 5,000 rows are returned in a single CSV.

Response:

- `Content-Type: text/csv; charset=utf-8`
- `Content-Disposition: attachment; filename="projects-YYYY-MM-DD.csv"`

CSV columns: `projectNo, name, degreeType, portfolio, category, criticality, lifecycleStatus, releaseState, popularity, createdAt`.

### GET `/api/projects/:id` (any caller)

- Students and unauthenticated callers do not receive `instructorNotes` or `guestContact`.
- Sponsors / instructors / admins receive the full document.

### PATCH `/api/projects/:id`

- Sponsor: only their own project, only while `lifecycleStatus ∈ {draft, submitted, under_review}`. May not change `releaseState`, `status` or `sponsorId`.
- Instructor: only `instructorNotes` is honoured; other fields are silently dropped.
- Admin: all fields.
- Unknown fields are rejected by the global `ValidationPipe`.

### POST `/api/projects/:id/approve-guest` (admin)

Promotes `pending_guest_review` to `pending_sponsor_confirmation` and dispatches an approval email to `guestContact.email`. The default `EmailService` only logs the message; replace it with a real SMTP transport when ready.

### POST `/api/projects/:id/sponsor-confirm` (admin)

```json
{ "sponsorId": "67100ab1c2d3e4f5a6b7c8d9" }
```

Binds the project to a sponsor user, moves to `submitted`, and clears `guestContact`.

### PATCH `/api/projects/:id/status` (admin)

```json
{ "lifecycleStatus": "under_review", "releaseState": "Final" }
```

`lifecycleStatus` transitions are enforced against the whitelist; illegal moves return `400`.

### POST `/api/projects/:id/votes` (student)

```json
{ "rank": 1 }
```

A student may hold at most one vote per rank. Casting at the same rank against a different project transparently rebinds the vote and recomputes counters and popularity for both affected projects.

`popularity = 1 * first + 0.5 * second + 0.25 * third`.

## Error responses

Standard NestJS shape:

```json
{
  "statusCode": 403,
  "message": "Role student is not allowed for this resource",
  "error": "Forbidden"
}
```

## Local development tips

- Set `SEED_DEMO_USERS=true` before starting the backend to provision the four role accounts (`admin@cas.local`, `student@cas.local`, `sponsor@cas.local`, `instructor@cas.local`); default password `DemoPass123!`. Then call `POST /api/auth/login` to obtain an `access_token` for any role.
- Set `SEED_DEMO_PROJECTS=true` to populate three demo projects on first boot (idempotent by name).
- Single-node Mongo deployments do not support multi-document transactions; the votes endpoint detects this and falls back to non-transactional writes automatically.
