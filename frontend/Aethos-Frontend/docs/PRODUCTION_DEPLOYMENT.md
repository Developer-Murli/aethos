# Production deployment notes

## Recommended browser topology

Serve the React static bundle and reverse-proxy the service paths through one public HTTPS origin:

- `/api/analytics/` → Analytics.
- `/api/` → API Management.
- `/health/management` → Management `/health`.
- `/health/gateway` → Gateway `/health`.
- `/health/analytics` → Analytics `/health`.
- `/gateway/` → disabled by default until Gateway access policy is reviewed.

This same-origin pattern avoids browser CORS for these frontend requests. If using different browser origins, explicitly configure a strict CORS allowlist in every exposed backend.

## Build

```bash
docker build -t aethos-frontend:latest .
```

Run the container on a network where backend service names used in `deploy/nginx.conf` resolve. Replace these names if your Compose or orchestration names differ.

## Release checklist

- [ ] Verify the exact backend commit and DTOs deployed.
- [ ] Resolve Smart Gateway `anyRequest().permitAll()` or document the intentional public-route model with edge/network controls.
- [ ] Keep Nginx `/gateway/` returning 503 until access policy is approved.
- [ ] Store DB/JWT/Kafka/Redis/Mongo credentials outside the frontend and image.
- [ ] Use HTTPS and secure proxy headers.
- [ ] Use an HttpOnly/Secure/SameSite session architecture for stronger production authentication when backend support is ready.
- [ ] Configure backend CORS only if cross-origin browser calls are required.
- [ ] Verify allowed methods and headers, including `Authorization`, `Content-Type`, `Idempotency-Key`, and custom correlation headers as applicable.
- [ ] Expose required Gateway response headers if a cross-origin frontend is used.
- [ ] Verify all three services and dependencies using operational readiness checks.
- [ ] Test tenant isolation, platform scope, analytics time limits and direct API access.
- [ ] Run frontend lint/build and service integration tests.
- [ ] Verify SPA fallback and deep-link refresh through Nginx.
- [ ] Configure logs, monitoring, backups and rollback procedure.
