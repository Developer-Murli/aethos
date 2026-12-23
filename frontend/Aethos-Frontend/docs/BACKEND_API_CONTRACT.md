# GateKeeper backend integration contract for the Aethos frontend

This document reflects the backend source included with the frontend update. Confirm it against the exact backend commit deployed to each environment.

## Services

| Service | Default local port | Browser-facing path via Vite/Nginx |
|---|---:|---|
| API Management | 8082 | `/api/**` |
| Analytics | 8083 | `/api/analytics/**` |
| Smart Gateway | 8081 | `/gateway/**` (disabled in production Nginx by default) |

## API Management

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/login` | Public |
| GET | `/health` | Public |
| GET/POST | `/api/platform/organizations` | PLATFORM_ADMIN |
| GET/PUT/PATCH/DELETE | `/api/platform/organizations/{id}` and `/status` | PLATFORM_ADMIN |
| GET/POST/PUT/DELETE | `/api/platform/organizations/{organizationId}/tenant-admin` | PLATFORM_ADMIN |
| GET/PUT | `/api/tenant/organization` | TENANT_ADMIN |
| GET/POST | `/api/tenant/routes` | TENANT_ADMIN |
| GET/PUT/PATCH/DELETE | `/api/tenant/routes/{id}` and `/status` | TENANT_ADMIN |
| GET | `/api/tenant/route-versions/{routeId}` | TENANT_ADMIN |
| GET | `/api/tenant/audit-records` | TENANT_ADMIN |

## Analytics

Analytics `SecurityConfig` requires either `TENANT_ADMIN` or `PLATFORM_ADMIN` for `/api/analytics/**` and permits `/health`.

| Method | Endpoint | Parameters | Access/scope |
|---|---|---|---|
| GET | `/api/analytics/summary` | `from`, `to`, optional `organizationId` | Platform optional organization filter; Tenant scope from JWT |
| GET | `/api/analytics/outcomes` | `from`, `to`, optional `organizationId` | Platform optional organization filter; Tenant scope from JWT |
| GET | `/api/analytics/routes` | `from`, `to`, optional `organizationId`, `limit` | Requires exactly one effective organization scope |

Summary response fields: `from`, `to`, `totalRequests`, `successful`, `clientErrors`, `serverErrors`, `rateLimited`, `idempotencyReplays`, `avgDurationMs`, `maxDurationMs`.

Outcome rows: `outcome`, `count`.

Route rows: `routeId`, `requests`, `avgDurationMs`, `maxDurationMs`, `serverErrors`.

Time window defaults to the last 24 hours. `from` must be before `to`; duration cannot exceed 31 days. Slowest-route limit is normalized by the backend to 1–50 (default 10). For PLATFORM_ADMIN, `/routes` requires `organizationId`; it is not a global all-organization route aggregation. For TENANT_ADMIN, the backend takes organization scope from the signed JWT and ignores a supplied `organizationId` parameter.

## Health

- Management `/health`: `serviceStatus`, `dbStatus`, `timeStamp`.
- Gateway `/health`: `serviceName`, `serviceDescription`, `appStatus`.
- Analytics `/health`: `serviceName`, `serviceDescription`, `appStatus`.

Gateway and Analytics health are application-level checks in the supplied source; they do not independently report every dependency.

## Smart Gateway

The controller maps `/**` and passes the request into the gateway service. The Vite development proxy maps `/gateway/<path>` to `http://localhost:8081/<path>`.

The supplied Gateway `SecurityConfig` currently permits all requests. Review `docs/SECURITY_NOTES.md` before exposing the Gateway or enabling the Playground outside an isolated trusted environment.
