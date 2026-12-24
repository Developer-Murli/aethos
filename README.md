# Aethos: Multi-tenant API Gateway Platform

Aethos is a Spring Boot API gateway with a separate control plane and an analytics pipeline.
Tenants configure routes through an admin UI; the gateway applies rate limits, idempotency and
header rules to live traffic and publishes request events to Kafka for analytics.

### Live Architecture & Demo Walkthrough (8 Mins)
[![Watch Aethos Live Demo](docs/platform-overview.png)](https://youtu.be/-i6aCx3GLKE)
> *Click the image above to watch the 8-minute walkthrough on YouTube (Docker Compose startup, dynamic routing, rate limiting, idempotency, and live Kafka analytics).*

## Architecture

```mermaid
flowchart LR
    Client(["API client"]) --> GW["Smart Gateway<br/>data plane :8081"]
    GW -->|"forward"| T["Tenant backend services"]
    GW <-->|"rate limits, idempotency"| R[("Redis")]
    GW -->|"access events"| K{{"Kafka"}}
    K --> A["Analytics service :8083"]
    A --> M[("MongoDB")]
    Admin(["Tenant / platform admin"]) --> UI["React admin UI :3000"]
    UI --> MG["API Management<br/>control plane :8082"]
    UI --> A
    MG --> DB[("MySQL")]
    MG -->|"route-change events"| K
    K -->|"refresh"| GW
    GW -->|"load routes at startup"| MG
```


| Service | Role |
|---|---|
| `smart-gateway-service` | Data plane. Routes live traffic, enforces policies, forwards requests |
| `api-management-service` | Control plane. Organizations, admins, routes, versions, audit log, JWT login |
| `analytics-service` | Consumes access events, stores them in MongoDB, serves statistics |
| `frontend` | React admin UI |
| `demo-target-service` | Small downstream service used for demos and load tests |

## Features
- **Dynamic routing:** routes stored in MySQL, held in memory in the gateway, refreshed by Kafka events, no restart needed
- **Multi-tenancy:** every route belongs to an organization; a tenant admin can only see and change their own
- **Rate limiting:** per route and client IP, atomic Redis Lua script, fails closed if Redis is down
- **Idempotency:** `Idempotency-Key` on POST, atomic claim with `SET NX`, request fingerprint, 24 h replay
- **Header rules:** per-route ADD/REMOVE on request and response, protected headers ignored
- **Timeouts and errors:** per-route timeout, 504 on timeout, 502 when the target is unreachable
- **Analytics:** non-blocking Kafka publishing, deduplicated by event ID, per-tenant statistics API
- **Route versioning and audit log** for every configuration change

## UI Walkthrough

### Tenant Route Configuration & Traffic Analytics

| Route Management | Live Traffic Analytics |
| :---: | :---: |
| ![Tenant API Routes](docs/tenant-api-routes.png) | ![Tenant Traffic Analytics](docs/tenant-traffic-analytics.png) |

### Interactive API Playground
![Tenant API Playground](docs/tenant-api-playground.png)

<details>
<summary><strong>Click to view all Platform & Tenant Admin screens (6 more screenshots)</strong></summary>
<br>

| Platform Organizations | Platform System Health |
| :---: | :---: |
| ![Platform Organizations](docs/platform-organizations.png) | ![Platform System Health](docs/platform-system-health.png) |

| Platform Global Analytics | Tenant Overview |
| :---: | :---: |
| ![Platform Analytics](docs/platform-analytics.png) | ![Tenant Overview](docs/tenant-overview.png) |

| Tenant Audit Log | Tenant Organization Settings |
| :---: | :---: |
| ![Tenant Audit Log](docs/tenant-auditlog.png) | ![Tenant Settings](docs/tenant-organization-settings.png) |

</details>

## Run it
Requirements: Docker Desktop.
```bash
docker compose --profile app up -d --build
powershell -ExecutionPolicy Bypass -File scripts/seed-demo-data.ps1 -PlatformPassword "<platform password>"
```
Seeded demo accounts (local demo only): `platform_admin` / `platform123`. Change before any public deployment.

Open http://localhost:3000. Demo login (local demo only): `foodfast-admin` / `Demo@12345`.
Try: `curl http://localhost:8081/foodfast/orders/101`

## Measured results
Setup: i5-11400H (6 cores), 8 GB RAM, Windows. All services, Kafka, Redis and MongoDB on one machine,
services run directly on the host. Tool: k6. Raw results are in `load-tests/results`.

| Test | Result |
|---|---|
| Max throughput, 50 concurrent users, 60 s | ~4,800 req/s, p95 11.8 ms, p99 21.9 ms |
| Requests / errors across 3 runs | 872,058 / 0 |
| Steady 1,000 req/s | median 1.2 ms, p95 2.6 ms, 0% errors |
| Rate limit under concurrency (limit 100, 300 simultaneous) | exactly 100 allowed, 200 rejected (429) |
| Idempotency, 50 simultaneous identical POSTs | payment executed once (50 times without idempotency) |
| Analytics capture at 1,000 req/s | 59,827 of 59,827 events |

Failure behaviour: Redis down returns 503 on policy routes and 200 elsewhere; target down returns 502;
Analytics, Kafka or Management down never interrupted live traffic; 11 of 11 events recovered after an analytics restart.

## Design decisions

- **Control Plane & Data Plane Separation:** Separated API Management from Smart Gateway to avoid database calls during request processing. The Gateway uses an in-memory route registry for faster request matching.

- **Atomic Route Refresh:** Used `AtomicReference` for thread-safe route snapshot replacement and Kafka events for configuration updates, allowing routes to refresh without restarting the Gateway.

- **Atomic Rate Limiting:** Used Redis Lua scripts to execute `INCR`, `EXPIRE` and `TTL` atomically, ensuring consistent rate-limit enforcement under concurrent requests.

- **Idempotency with Redis `SET NX`:** Used atomic key acquisition and request fingerprinting to prevent duplicate concurrent POST processing and replay previously successful responses for 24 hours.

- **Asynchronous Analytics:** Used a bounded queue and Kafka to publish access events outside the synchronous request path. Analytics consumes events and stores them in MongoDB using unique event IDs to prevent duplicate storage.


## Known limitations
- The gateway needs Management reachable at startup to load its routes
- While Kafka is down, route changes are not received until it returns
- Events published during a Kafka outage are lost, by design, so live traffic never waits for analytics
- At maximum throughput (~4,800 req/s) analytics recorded about 79% of events
- Idempotency keys are scoped by organization, route and caller token

## Project structure
`api-management-service/` `smart-gateway-service/` `analytics-service/` `demo-target-service/` `frontend/` `load-tests/` `docs/` `scripts/` `compose.yaml`