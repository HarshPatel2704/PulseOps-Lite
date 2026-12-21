# PulseOps Lite – Client

React (Vite) frontend for PulseOps Lite.

## Setup

```bash
cd client
npm install
cp .env.example .env   # set VITE_API_URL if needed
npm run dev            # http://localhost:5173
npm run build          # production build
npm test               # vitest + testing library
npm run lint           # eslint
```

## Env
- `VITE_API_URL` – backend API base (default `http://localhost:5000/api`)

## Architecture

- `src/api/axios.js` – centralized Axios instance. Attaches `Authorization: Bearer <token>` from `localStorage` (`pulseops_token`). On `401` (non-auth pages) it dispatches `pulseops:unauthorized`; `AuthContext` clears session and `ProtectedRoute` redirects to `/login`.
- `src/context/AuthContext.jsx` – auth state (`user`, `login`, `register`, `logout`), session persisted in `localStorage` (`pulseops_user` + token). *Trade-off:* localStorage is convenient for this assessment but vulnerable to XSS; a production build should prefer httpOnly, sameSite cookies + CSRF protection.
- `src/components/ProtectedRoute.jsx` – guards app routes; redirects unauthenticated users to `/login`.
- `src/components/Layout.jsx` – shell (responsive sidebar + topbar + outlet).
- Reusable UI: `DashboardCard`, `StatusBadge`, `SeverityBadge`, `DataTable`, `LoadingSpinner`, `ErrorMessage`, `EmptyState`, `ConfirmationModal`.

## Pages / API mapping
- Login/Register -> `POST /api/auth/login`, `POST /api/auth/register`
- Dashboard -> `GET /api/dashboard` (real aggregated stats)
- Services -> `GET/POST/PUT/DELETE /api/services` (admin-only mutations; UI gated by role, backend enforced)
- Alerts -> `GET/POST /api/alerts`, `PATCH /api/alerts/:id/status`
- Incidents -> `GET/POST /api/incidents`, `GET /api/users` (assignee list)
- Incident details -> `GET /api/incidents/:id`, `PATCH /assign|acknowledge|resolve`

All data is fetched from the backend (no hardcoded records/counts).
