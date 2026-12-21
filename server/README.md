# PulseOps Lite – Server

Express/MongoDB API for PulseOps Lite (incident & alert management).

## Setup

1. Install dependencies:
   ```bash
   cd server
   npm install
   ```
2. Create env file:
   ```bash
   cp .env.example .env
   ```
   Fill `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and optional `ADMIN_*` seed values.

3. Run:
   ```bash
   npm run dev   # dev (node --watch)
   npm start     # prod
   npm run seed:admin  # controlled admin creation using ADMIN_* env vars
   npm test      # jest + supertest (mocked DB)
   ```

Server defaults to `http://localhost:5000`.

## Environment variables

| Name | Description |
|---|---|
| PORT | API port (default 5000) |
| MONGO_URI | MongoDB Atlas connection string |
| JWT_SECRET | Secret for signing JWTs |
| CLIENT_URL | Allowed CORS origin(s); comma-separated values supported |
| ADMIN_NAME | Name used by the controlled admin seed script |
| ADMIN_EMAIL | Email used by the controlled admin seed script |
| ADMIN_PASSWORD | Password used by the controlled admin seed script |

## API summary

Base URL: `/api`

### Auth
- `POST /api/auth/register` – register (public, creates `responder` role). Body: `{name,email,password}`
- `POST /api/auth/login` – login. Body: `{email,password}`. Returns JWT.
- `GET /api/auth/me` – current user (Bearer token).

### Services (auth required; create/update/delete = admin)
- `POST /api/services` – create
- `GET /api/services` – list (filters: `environment,status,search`)
- `GET /api/services/:id` – get one
- `PUT /api/services/:id` – update
- `DELETE /api/services/:id` – delete (blocked if unresolved incidents exist)

### Alerts (auth required)
- `POST /api/alerts` – create (dedup by `service+deduplicationKey` when key provided & active alert exists)
- `GET /api/alerts` – list (filters: `severity,status,service,search`)
- `GET /api/alerts/:id` – get one
- `PATCH /api/alerts/:id/status` – update status (`new -> acknowledged -> resolved`)

### Incidents (auth required)
- `POST /api/incidents` – create (links service/alert, records creator, activity history)
- `GET /api/incidents` – list (filters: `severity,status,service,assignedTo,search`)
- `GET /api/incidents/:id` – get one
- `PATCH /api/incidents/:id/assign` – assign responder `{assignedTo}`
- `PATCH /api/incidents/:id/acknowledge` – acknowledge `{note?}`
- `PATCH /api/incidents/:id/resolve` – resolve `{resolutionNote?}`

Status transitions: `open -> acknowledged -> resolved` (invalid transitions return 400). Each transition records user + timestamp in `activityHistory`.

### Dashboard
- `GET /api/dashboard` – aggregated stats from MongoDB (totals, severity/status counts, service health, recent incidents).

### Users
- `GET /api/users` – protected list of users for assignment UI (non-sensitive fields only).

### Health
- `GET /api/health`

## Auth & authorization

- JWT (Bearer) signed with `JWT_SECRET`, 7d expiry.
- Passwords hashed with `bcryptjs` (never stored/returned in plain text).
- Public registration always assigns `responder` role to prevent privilege escalation.
- `protect` middleware verifies token and loads user; `authorize('admin')` gates admin-only service mutations.
- Role is never trusted from user input on registration.

## Data relationships

- `Service` (1) — (many) `Alert` (`Alert.service` ref)
- `Service` (1) — (many) `Incident` (`Incident.service` ref)
- `Alert` (1, optional) — (many/1) `Incident` (`Incident.alert` ref)
- `User` (1) — (many) `Incident.createdBy`
- `User` (1) — (many) `Incident.assignedTo`
- `Incident.activityHistory[].by` refs `User`

## Notes / known limitations

- Tests use mocked models (no live MongoDB) to keep them runnable without credentials; for integration testing against a real DB, wire a test `MONGO_URI`.
- No refresh-token/blacklist mechanism (stateless JWT) — acceptable for assessment scope.
- Alert dedup is basic (exact `service + deduplicationKey` match for non-resolved alerts).
- No pagination yet (lists return full filtered sets); add `limit/skip` for large datasets.
