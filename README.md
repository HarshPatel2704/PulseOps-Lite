<<<<<<< HEAD
# PulseOps Lite – Cloud Incident & Alert Management Platform

## 1. Project overview

PulseOps Lite is a centralized incident and alert management platform for engineering teams. It provides a professional SaaS dashboard for monitoring services, ingesting alerts, creating incidents, assigning responders, and tracking incident resolution with an auditable activity history.

The application is a MERN stack project with an Express/MongoDB REST API and a React/Vite frontend.

## 2. Problem statement

Engineering teams often manage service health, alerts, and incidents across disconnected tools. This causes slow triage, unclear ownership, duplicate alerts, and poor visibility during outages.

PulseOps Lite solves this by centralizing operational data and enforcing a clear incident workflow:

```text
service → alert → incident → assignment → acknowledgement → resolution
```

## 3. Solution

PulseOps Lite provides:

- A REST API backed by MongoDB Atlas/Mongoose.
- JWT authentication and role-based authorization.
- A dark, responsive React dashboard.
- Real-time (on-demand) operational statistics from MongoDB aggregations.
- Alert deduplication and incident lifecycle validation.
- Reusable frontend components and centralized Axios handling.

## 4. Key features

- User registration/login with bcryptjs password hashing and JWT.
- Public registration always creates `responder`; admin accounts are created via a controlled seed script.
- Service CRUD with admin-only mutations and delete protection for unresolved incidents.
- Alert creation, filtering, search, deduplication, status updates, and detail view.
- Incident creation, filtering, search, assignment, acknowledgement, resolution, and activity timeline.
- Dashboard statistics: total/open/acknowledged/resolved/critical incidents, alerts, services, service health, and recent incidents.
- Responsive dark SaaS UI with loading, error, empty, confirmation, and success states.

## 5. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router DOM, Axios, Bootstrap 5, custom CSS, Lucide React |
| Backend | Node.js, Express.js, Mongoose, JWT, bcryptjs, express-validator, cors, morgan |
| Database | MongoDB Atlas |
| Testing | Jest, Supertest, Vitest, Testing Library |
| Documentation | Markdown, Mermaid |

## 6. Application architecture

```mermaid
flowchart LR
  subgraph Browser["Browser"]
    UI["React/Vite SPA"]
    AuthCtx["AuthContext + localStorage"]
    Axios["Centralized Axios client"]
    UI --> AuthCtx
    UI --> Axios
  end

  subgraph API["Express API"]
    Routes["Routes"]
    Middleware["Auth / RBAC / Validation / Error middleware"]
    Controllers["Controllers"]
    Models["Mongoose models"]
    Routes --> Middleware --> Controllers --> Models
  end

  DB[("MongoDB Atlas")]

  Axios -->|"REST + Bearer JWT"| Routes
  Models --> DB
```

### Important technical decisions

- The backend is API-first with consistent `{ success, message, data, details }` responses.
- Auth is stateless JWT; the frontend stores token and basic user data in `localStorage` for assessment simplicity.
- On `401`, Axios dispatches a centralized event; `AuthContext` clears session and `ProtectedRoute` redirects to login.
- Admin privileges are never accepted from public registration; they are provisioned via env-driven seed script.
- Dashboard data is calculated from MongoDB at request time; no hardcoded counts.

## 7. Database models

### User

`name`, `email` (unique), `password` (hashed, excluded by default), `role` (`admin`/`responder`), timestamps.

### Service

`name` (unique), `description`, `environment` (`development`/`staging`/`production`), `status` (`operational`/`degraded`/`down`), `owner`, timestamps. Indexes on name/environment/status.

### Alert

`title`, `description`, `source`, `severity` (`critical`/`high`/`medium`/`low`), `status` (`new`/`acknowledged`/`resolved`), `service` ref, `deduplicationKey`, timestamps. Indexes on `service + deduplicationKey` and `severity + status + createdAt`.

### Incident

`title`, `description`, `severity`, `status` (`open`/`acknowledged`/`resolved`), `service` ref, optional `alert` ref, `assignedTo` ref, `createdBy` ref, `resolutionNote`, `activityHistory[]`, `resolvedAt`, timestamps. Indexes on `status + severity + createdAt` and `service`.

### Relationships

- One Service has many Alerts.
- One Service has many Incidents.
- An Incident can reference one Alert.
- Users create and are assigned Incidents.
- Incident activity history entries reference the acting User.

## 8. API endpoint documentation

Base URL: `/api`

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register responder account |
| POST | `/auth/login` | Public | Login and receive JWT |
| GET | `/auth/me` | Bearer | Current user |

### Services

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/services` | Bearer | List/filter services |
| GET | `/services/:id` | Bearer | Get service |
| POST | `/services` | Admin | Create service |
| PUT | `/services/:id` | Admin | Update service |
| DELETE | `/services/:id` | Admin | Delete service (blocked when unresolved incidents exist) |

Query filters: `environment`, `status`, `search`.

### Alerts

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/alerts` | Bearer | List/filter alerts |
| GET | `/alerts/:id` | Bearer | Get alert |
| POST | `/alerts` | Bearer | Create alert with deduplication |
| PATCH | `/alerts/:id/status` | Bearer | Update alert status |

Query filters: `severity`, `status`, `service`, `search`. Valid transitions: `new → acknowledged → resolved`.

### Incidents

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/incidents` | Bearer | List/filter incidents |
| GET | `/incidents/:id` | Bearer | Get incident |
| POST | `/incidents` | Bearer | Create incident |
| PATCH | `/incidents/:id/assign` | Bearer | Assign responder |
| PATCH | `/incidents/:id/acknowledge` | Bearer | Acknowledge incident |
| PATCH | `/incidents/:id/resolve` | Bearer | Resolve incident |

Query filters: `severity`, `status`, `service`, `assignedTo`, `search`. Valid transitions: `open → acknowledged → resolved`.

### Dashboard and users

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/dashboard` | Bearer | Real MongoDB statistics |
| GET | `/users` | Bearer | Responder/user list for assignment UI |
| GET | `/health` | Public | API health check |

## 9. Installation instructions

Prerequisites: Node.js 20.19+ (recommended for Mongoose 9), npm, MongoDB Atlas cluster.

```bash
# Backend
cd server
npm install
cp .env.example .env
# edit .env with MONGO_URI, JWT_SECRET, CLIENT_URL, ADMIN_* values

# Frontend
cd client
npm install
cp .env.example .env
# edit VITE_API_URL if needed
```

## 10. Environment variable instructions

### `server/.env`

| Variable | Example | Notes |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb+srv://...` | Never commit real credentials |
| `JWT_SECRET` | long random string | Required at startup |
| `CLIENT_URL` | `http://localhost:5173` | Comma-separated for multiple deployed origins |
| `ADMIN_NAME` | `PulseOps Admin` | Used only by seed script |
| `ADMIN_EMAIL` | `admin@pulseops.local` | Used only by seed script |
| `ADMIN_PASSWORD` | strong secret | Used only by seed script |

### `client/.env`

| Variable | Example | Notes |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Set to deployed backend URL in production |

## 11. How to run the backend

```bash
cd server
npm run dev       # development (node --watch)
npm start         # production
npm run seed:admin
npm test          # Jest + Supertest (mocked DB)
```

The API defaults to `http://localhost:5000`.

## 12. How to run the frontend

```bash
cd client
npm run dev       # http://localhost:5173
npm run build
npm run preview
npm test
npm run lint
```

## 13. Screenshots

Screenshots were not generated in this environment because no browser session was available for capture. Before submission, capture and add:

```text
docs/screenshots/login.png
docs/screenshots/dashboard.png
docs/screenshots/services.png
docs/screenshots/alerts.png
docs/screenshots/incidents.png
docs/screenshots/incident-details.png
```

Suggested reference table:

| Screen | File | Status |
|---|---|---|
| Login | `docs/screenshots/login.png` | Pending manual capture |
| Dashboard | `docs/screenshots/dashboard.png` | Pending manual capture |
| Services | `docs/screenshots/services.png` | Pending manual capture |
| Alerts | `docs/screenshots/alerts.png` | Pending manual capture |
| Incidents | `docs/screenshots/incidents.png` | Pending manual capture |
| Incident details | `docs/screenshots/incident-details.png` | Pending manual capture |

## 14. Testing documentation

See [`docs/TESTING.md`](docs/TESTING.md) for detailed test cases, inputs, expected results, actual results, and pass/fail status.

Summary of executed commands:

- `server: npm test` — 23/23 backend tests passed.
- `client: npm test` — 4/4 frontend tests passed.
- `client: npm run lint` — 0 errors, 1 non-blocking warning.
- `client: npm run build` — production build passed.
- Production npm audits — 0 vulnerabilities for both apps.

No live MongoDB Atlas test and no deployed browser end-to-end test were executed.

## 15. AI Development Experience – Code0

See [`docs/CODE0.md`](docs/CODE0.md) for the full activity-by-activity documentation.

Summary: Code0 assisted with repository understanding and architecture planning, Express REST API development, MongoDB schema design, React component development/MERN integration, and debugging/QA refactoring. Each activity records the task, problem, assistance, independent verification, and outcome. A template is included for any additional Code0 sessions.

## 16. Deployment readiness

### Environment-based backend URL

The frontend uses `VITE_API_URL` from `client/.env`; no production API URL is hardcoded in application code.

### Production configuration

The backend uses env vars for port, MongoDB, JWT secret, CORS origin(s), and admin seed data. Start command is `npm start`. CORS rejects unknown origins.

### CORS

`CLIENT_URL` accepts one or more comma-separated origins. Deployed frontend origin must be added to backend env.

### MongoDB Atlas

Connection is handled in `server/config/db.js`. Server startup fails clearly if `MONGO_URI` or `JWT_SECRET` is missing.

### Secrets

No real database credentials or JWT secrets are committed. Only `.env.example` files with placeholders are tracked. Root `.gitignore` excludes `.env` files, dependency folders, build output, logs, coverage, and OS files.

### Production npm audit

`npm audit --omit=dev` passed with 0 vulnerabilities for both apps. Development-only advisories remain in Jest/Vitest transitive packages.

### Deployment instructions

#### Vercel frontend

1. Import the repository and set the project root to `client`.
2. Build command: `npm run build`; output: `dist`.
3. Add env var `VITE_API_URL=https://<render-backend-url>/api`.
4. Deploy. No deployment success is claimed here.

#### Render backend

1. Create a Web Service from the `server` directory.
2. Build command: `npm install`; start command: `npm start`.
3. Add env vars: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=https://<vercel-frontend-domain>`.
4. Run `npm run seed:admin` manually in the service shell with `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` set to create the initial admin.
5. Deploy. No deployment success is claimed here.

#### MongoDB Atlas

1. Create a cluster and database user.
2. Allow the backend deploy IP or `0.0.0.0/0` only for controlled deployments.
3. Copy the connection string into backend `MONGO_URI`.
4. Verify connectivity by starting the backend and checking `MongoDB connected` in logs.

## 17. Known limitations

- JWT tokens are stored in `localStorage`, which is vulnerable to XSS; production should prefer httpOnly SameSite cookies plus CSRF protection.
- Backend automated tests use mocked Mongoose models; they do not verify a live MongoDB Atlas connection.
- No refresh-token/revocation mechanism is implemented.
- Alert deduplication is exact-match on `service + deduplicationKey` for active alerts.
- Pagination is implemented client-side on incidents; backend list endpoints return full filtered sets.
- Screenshots and deployed environment verification are still pending.
- Development-only npm audit advisories remain in test tooling.

## 18. Future improvements

- Add server-side pagination and sorting.
- Add refresh tokens or secure cookie sessions.
- Add rate limiting and helmet security headers.
- Add live MongoDB integration tests using a test database.
- Add role management UI for admins.
- Add severity/status charts based on full datasets rather than recent incidents only.
- Add CI workflow for lint, build, backend tests, and frontend tests.
=======
# PulseOps-Lite
Cloud Incident and Alert Management System built using the MERN stack.
>>>>>>> c93d2c68f1ace7c6fc62e8d29515ac8d2c80269f
