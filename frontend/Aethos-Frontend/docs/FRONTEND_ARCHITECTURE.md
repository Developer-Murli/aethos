# Frontend architecture

## Route groups

- `/platform/**`: PLATFORM_ADMIN routes.
- `/tenant/**`: TENANT_ADMIN routes.
- `/login`: public sign-in.
- `/forbidden`: authenticated but unauthorized role.

All new route definitions are in `src/config/access.config.js`; the matching sidebar is in `src/config/navigation.config.js`.

## API clients

`src/services/api/apiClient.js` exports four clients:

- `apiClient`: Management Service, base `/api`, automatically attaches the Management Bearer JWT.
- `analyticsClient`: Analytics Service, base `/api/analytics`, automatically attaches the Management Bearer JWT and shares 401 logout handling.
- `healthClient`: same-origin health aliases, no auth header.
- `gatewayClient`: same-origin `/gateway`, deliberately does not auto-attach the Management JWT.

The Vite proxy and production Nginx routing must keep `/api/analytics/` ahead of generic `/api/`.

## Analytics

`src/features/analytics/services/analyticsService.js` is the service layer. `AnalyticsPage.jsx` is shared by Platform Admin and Tenant Admin. It derives the role from AuthProvider and varies the organization filter and route-stat behavior accordingly.

Analytics time windows use ISO-8601 Instants and must remain within the backend's 31-day maximum. Do not add fake time-series graphs until a time-bucket endpoint is implemented.

## Health

`src/services/health/healthService.js` calls the three health aliases. System Health polls every 30 seconds while its page is open and supports manual refresh. Health state is intentionally presented as service/application status, not a complete infrastructure dependency graph.

## API Playground

The Playground loads active tenant routes via the Management API and sends a request through the Gateway path proxy. It validates the selected route prefix and allowed HTTP methods in the UI. These checks are usability safeguards, not server security. The feature is disabled unless `VITE_ENABLE_API_PLAYGROUND=true`; the current Gateway access policy must be reviewed before public exposure.

## Preserving tenant boundaries

Analytics tenant scope is enforced server-side from the signed JWT. Do not send tenant-selected `organizationId` parameters. Clear or invalidate user-scoped client data on logout/account changes if query caching is introduced later.
