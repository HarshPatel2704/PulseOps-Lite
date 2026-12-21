# Testing Documentation

## Scope

This document records the automated tests that were actually executed during the quality review. No live MongoDB Atlas instance was configured in this environment, so backend API tests use mocked Mongoose models (Jest + Supertest). Frontend tests use Vitest + Testing Library with mocked API/auth contexts.

## Commands executed

```bash
cd server && npm test
cd client && npm test
cd client && npm run lint
cd client && npm run build
cd server && npm audit --omit=dev
cd client && npm audit --omit=dev
```

## Actual command results

| Command | Result |
|---|---|
| `server: npm test` | PASS — 1 suite, 23 tests passed, 0 failed (final run completed in 3.403s) |
| `client: npm test` | PASS — 1 suite, 4 tests passed, 0 failed (final run completed in 6.01s) |
| `client: npm run lint` | PASS with 1 warning — `react-refresh/only-export-components` in `AuthContext.jsx` (0 errors) |
| `client: npm run build` | PASS — Vite production build succeeded |
| `server: npm audit --omit=dev` | PASS — 0 production vulnerabilities after upgrading Mongoose to v9 |
| `client: npm audit --omit=dev` | PASS — 0 production vulnerabilities |

Development-only npm audit findings remain (Jest `glob` advisory and Vitest `tinypool` advisory). These do not ship in production builds.

## Backend API test cases

All backend tests were executed with Bearer auth where required. “Actual result” below reflects the executed Jest run.

| # | Test case | Input | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| 1 | Health check | `GET /api/health` | 200 + success true | 200 + success true | PASS |
| 2 | Registration with valid information | `POST /api/auth/register` `{name:"Admin User",email:"admin@test.com",password:"password123"}` | 201 + JWT + role `responder` | 201 + JWT + role `responder` | PASS |
| 3 | Registration with duplicate email | Same email as test 2 | 409 | 409 | PASS |
| 4 | Login with invalid credentials | Wrong password | 401 | 401 | PASS |
| 5 | Login with valid credentials | Correct email/password | 200 + JWT | 200 + JWT | PASS |
| 6 | Protected API without token | `GET /api/services` no token | 401 | 401 | PASS |
| 7 | Create service | Admin Bearer token + valid payload | 201 | 201 | PASS |
| 8 | Update service | `PUT /api/services/:id` `{status:"degraded"}` | 200 + status degraded | 200 + status degraded | PASS |
| 9 | Service invalid input | `{status:"invalid-status"}` | 400 | 400 | PASS |
| 10 | Missing service | `GET /api/services/000000000000000000000000` | 404 | 404 | PASS |
| 11 | Create alert | Valid title, severity, service, dedup key | 201 + `deduplicated:false` | 201 + `deduplicated:false` | PASS |
| 12 | Alert deduplication | Same service + same active dedup key | 200 + `deduplicated:true` | 200 + `deduplicated:true` | PASS |
| 13 | Alert invalid input | `{title:"X"}` missing service | 400 | 400 | PASS |
| 14 | Create incident | Valid title, severity, service, linked alert | 201 | 201 | PASS |
| 15 | Register responder | `POST /api/auth/register` responder user | 201 | 201 | PASS |
| 16 | Assign incident | `PATCH /api/incidents/:id/assign` valid responder id | 200 + assigned responder | 200 + assigned responder | PASS |
| 17 | Acknowledge incident | `PATCH /api/incidents/:id/acknowledge` note | 200 + status acknowledged | 200 + status acknowledged | PASS |
| 18 | Resolve incident | `PATCH /api/incidents/:id/resolve` resolution note | 200 + status resolved | 200 + status resolved | PASS |
| 19 | Invalid status transition | Acknowledge an already resolved incident | 400 | 400 | PASS |
| 20 | Dashboard stats | `GET /api/dashboard` | 200 + stats.totalIncidents >= 1 | 200 + stats.totalIncidents >= 1 | PASS |
| 21 | Invalid ObjectId | `GET /api/incidents/not-a-valid-id` | 400 | 400 | PASS |
| 22 | Missing incident | `GET /api/incidents/000000000000000000000000` | 404 | 404 | PASS |
| 23 | Delete blocked for active incident | Create service + active incident, then delete service | 409 | 409 | PASS |
| 24 | Delete service | Delete service without unresolved incidents | 200 | 200 | PASS |

## Frontend test cases

| # | Test case | Input | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| 1 | Login submit | Valid email/password typed into login form | `login()` called with email/password and navigate to `/` | `login()` called and navigate to `/` | PASS |
| 2 | Login validation | Submit empty form | “Email is required” shown; no API call | “Email is required” shown; no API call | PASS |
| 3 | Login API error | Mocked rejected login | “Invalid email or password” shown | Message shown | PASS |
| 4 | Registration validation | Mismatched confirm password | “Passwords do not match” shown; no API call | Message shown; no API call | PASS |

## Not executed

- No live MongoDB Atlas connection test was executed because no real `MONGO_URI`/credentials were available.
- No full browser end-to-end click-through against a deployed backend was executed. The documented workflow should be run manually after configuring `.env` files:

```text
register/login → dashboard → create service → create alert → create incident → assign → acknowledge → resolve → dashboard update
```
