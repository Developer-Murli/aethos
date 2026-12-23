# Aethos Frontend

A React + Vite administration console branded as Aethos, connected to the GateKeeper microservices platform. This update extends the existing Platform Admin and Tenant Admin workspaces with Analytics, multi-service health monitoring, a route-detail view, and a guarded API Playground while retaining the existing Management Service workflows.

## Features

### Platform Administrator

- Platform overview: organization lifecycle metrics and cross-organization Analytics summary.
- Organization list, creation, update, status transitions and soft deletion.
- Tenant administrator creation, update and deletion for an organization.
- Platform Analytics: all-organization summary/outcome data and organization-filtered slow-route statistics.
- System Health: Management, Smart Gateway and Analytics application health checks.
- Organization details link to organization-scoped traffic analytics.

### Tenant Administrator

- Tenant overview: organization, route and audit activity plus real Analytics summary and slowest routes.
- API route CRUD, activation/deactivation and header transformation configuration.
- Dedicated API route detail page.
- Route configuration history.
- Tenant audit records.
- Organization profile management.
- Traffic Analytics: summary, outcomes and slowest routes for the authenticated tenant.
- API Playground: implemented but disabled by default pending Gateway security review.

## Requirements

- Node.js 22 LTS or newer supported release (the supplied container build uses Node 22).
- npm 9+.
- API Management Service on port 8082.
- Smart Gateway Service on port 8081.
- Analytics Service on port 8083.

The backend infrastructure required by those services (MySQL, Redis, Kafka and MongoDB as configured) must also be running.

## Local development

1. Start the three Spring Boot services and their dependencies.
2. Copy `.env.example` to `.env`.
3. Confirm the service origins in `.env`:

   ```env
   VITE_MANAGEMENT_BACKEND_ORIGIN=http://localhost:8082
   VITE_GATEWAY_BACKEND_ORIGIN=http://localhost:8081
   VITE_ANALYTICS_BACKEND_ORIGIN=http://localhost:8083
   VITE_ENABLE_API_PLAYGROUND=false
   ```

4. Install and run:

   ```bash
   npm install
   npm run dev
   ```

5. Open `http://localhost:5173`.

Vite uses same-origin proxy paths:

| Browser path         | Backend                               |
| -------------------- | ------------------------------------- |
| `/api/analytics/**`  | Analytics `8083`                      |
| `/api/**`            | API Management `8082`                 |
| `/gateway/**`        | Smart Gateway `8081` (prefix removed) |
| `/health/management` | Management `/health`                  |
| `/health/gateway`    | Gateway `/health`                     |
| `/health/analytics`  | Analytics `/health`                   |

The `/api/analytics` proxy is configured before generic `/api` to ensure Analytics calls reach the correct service.

## Analytics behavior

The frontend uses the actual Analytics DTOs:

- Summary: `totalRequests`, `successful`, `clientErrors`, `serverErrors`, `rateLimited`, `idempotencyReplays`, `avgDurationMs`, `maxDurationMs`, `from`, `to`.
- Outcomes: `outcome`, `count`.
- Route statistics: `routeId`, `requests`, `avgDurationMs`, `maxDurationMs`, `serverErrors`.

Date windows default to the last 24 hours and cannot exceed 31 days. Platform Admin can request global summary and outcome aggregation. The slowest-route endpoint requires a single organization ID for Platform Admin, so the global page asks the administrator to select an organization before requesting route statistics. Tenant Admin scope is derived by the backend from the signed JWT; the frontend does not send an organization ID for tenant analytics.

The Analytics backend does not currently expose time-bucketed series or raw event search. The UI therefore does not invent hourly/daily traffic charts or an individual access-log table.

## API Playground security gate

The supplied Smart Gateway `SecurityConfig` uses `anyRequest().permitAll()`. The Playground is disabled by default. The frontend tenant route guard is not a security boundary, and Gateway requests can be made directly outside the React app.

To enable it in an isolated local environment only, set:

```env
VITE_ENABLE_API_PLAYGROUND=true
```

Then restart Vite. The Playground does not automatically attach the Management JWT because the Gateway proxy forwards request headers to downstream targets. It displays a security warning when enabled.

Do not expose the Playground or public `/gateway/` proxy until Gateway server-side authorization or a reviewed network/edge access policy has been implemented and tested. See `docs/SECURITY_NOTES.md`.

## Production deployment template

The project includes:

- `Dockerfile`: multi-stage frontend build and Nginx runtime.
- `deploy/nginx.conf`: same-origin routing for Management, Analytics and health endpoints; Gateway path returns 503 by default.
- `deploy/nginx-gateway-enabled.conf.example`: optional Gateway proxy snippet that must remain disabled until the Gateway security review is complete.
- `.dockerignore`.

Build the container from this frontend directory:

```bash
docker build -t aethos-frontend:latest .
```

Run it on a network where the backend service DNS names resolve as:

- `api-management-service:8082`
- `smart-gateway-service:8081`
- `analytics-service:8083`

Adjust `deploy/nginx.conf` upstream names if your Compose/Kubernetes service names differ. The frontend and API requests use one browser origin, so browser CORS is not needed for those proxied calls.

For separate public service origins, configure strict explicit CORS allowlists in each backend service. Do not use `*` for credentialed requests. Include only required methods and headers. Gateway response headers that browser clients need to read must also be exposed explicitly.

## Authentication and authorization

- Human dashboard roles: `PLATFORM_ADMIN`, `TENANT_ADMIN`.
- `GATEWAY_SERVICE` is an internal identity and is not admitted to the interactive dashboard.
- The current auth flow uses a Bearer JWT from Management login and stores the JWT plus minimum session metadata in `localStorage` until expiry or logout. Passwords are never stored. The session is shared across tabs for this Aethos origin.
- Analytics requests use the same signed Management JWT; Analytics validates it using the same configured HS256 signing secret as Management and scopes Tenant Admin data from the signed organization claim. Keep that secret server-side only.
- Frontend guards and navigation improve user experience only. Backend authorization is the actual security boundary.
- No fake refresh token or logout endpoint is implemented.

For production, consider an HttpOnly, Secure, SameSite cookie-backed BFF/session architecture and its CSRF strategy. That requires corresponding backend work.

## Validation commands

```bash
npm run lint
npm run build
npm run preview
```

The `npm run build` command generates the static app in `dist/`.

## Documentation

- `docs/BACKEND_API_CONTRACT.md` — verified service endpoints, response shapes and scoping rules.
- `docs/FRONTEND_ARCHITECTURE.md` — feature layout, clients and data-flow boundaries.
- `docs/SECURITY_NOTES.md` — Gateway access-policy concern, session and CORS notes.
- `docs/PRODUCTION_DEPLOYMENT.md` — reverse proxy, container build and deployment checklist.

## Known limitations

- No Analytics time-series API is currently available, so charts are based on real aggregate results only.
- No raw Gateway access-event listing endpoint is currently available.
- Gateway `/health` and Analytics `/health` report application-level status, not full Redis/Kafka/MongoDB readiness.
- The supplied Smart Gateway permits all requests. The production Nginx config blocks the frontend `/gateway/` path by default until this is resolved.
- `localStorage` is accessible to JavaScript and therefore exposed if an XSS vulnerability exists. For stronger production session security, consider a backend-for-frontend (BFF) with an HttpOnly, Secure, SameSite cookie and an appropriate CSRF strategy. This requires corresponding backend changes.
