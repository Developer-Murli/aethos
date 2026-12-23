# Aethos frontend security notes for Aethos

## Gateway access policy found in the supplied backend archive

The supplied `smart-gateway-service` `SecurityConfig` configures:

The gateway is intentionally public. Customer authentication is done by each tenant's backend. Gateway policies (route, method, rate limit, idempotency) are enforced in the gateway.

The Gateway controller maps `/**` and forwards matching paths to configured target services. The current frontend therefore does **not** treat its Tenant Admin route guard as a security boundary for the Gateway.

The API Playground is implemented but disabled by default (`VITE_ENABLE_API_PLAYGROUND=false`). The Management JWT is not automatically attached to Gateway requests because `ProxyService` forwards incoming request headers to target services. An operator can only enter a target authorization header explicitly in the Playground.

Before exposing `/gateway/` publicly:

1. Decide whether Gateway routes are intentionally public or require authentication.
2. Implement and test the intended server-side authentication/authorization policy.
3. If edge authentication is used, verify tenant scoping and route-level authorization at the trusted edge.
4. Verify that downstream targets receive only intended headers.
5. Add rate limits and abuse controls appropriate to the public traffic model.
6. Test direct requests that bypass the React application.

The included production Nginx configuration returns HTTP 503 for `/gateway/` by default. An optional proxy snippet is provided separately, but it must not be enabled until the security review is complete.

## Analytics JWT verification

The supplied Analytics `SecurityConfig` verifies Management-issued HS256 Bearer JWTs using its configured `security.jwt.secret`. In each environment, the Management issuer and Analytics verifier must use the same strong secret value. Configure it independently through secret management for both services; never place it in frontend variables, image build arguments, or browser-delivered configuration. Rotate it through a coordinated service rollout if it is ever exposed.

## Browser sessions

The current application stores the stateless Bearer JWT and minimum session metadata in `localStorage` so a valid login survives tab closure and browser restarts. Passwords are never stored. The session is shared by tabs under the same origin; signing in as another account replaces the active browser-origin session, and logout/expiry is synchronized across tabs.

`localStorage` is accessible to JavaScript. An XSS vulnerability could therefore expose the token. This is a persistence/usability choice, not stronger token protection. For stronger production session security, consider a backend-for-frontend (BFF) or HttpOnly, Secure, SameSite cookie-based session with an appropriate CSRF strategy. That requires corresponding backend changes. JWT expiry remains enforced by the frontend and backend; storing the token persistently does not extend its validity.

## Same-origin routing and CORS

Development requests use Vite's proxy. The included production Nginx configuration routes `/api/analytics/` to Analytics before routing general `/api/` to Management. Health aliases map to each service's `/health` endpoint.

When the browser communicates only with the same public origin, browser CORS is not needed for those requests. If services are exposed on separate browser origins instead, configure a strict explicit CORS allowlist in each service. Do not use wildcard origins with credentialed requests.

## Health semantics

Management `/health` reports `serviceStatus`, `dbStatus`, and `timeStamp`. Smart Gateway and Analytics `/health` report service metadata and `appStatus`. Those latter checks do not prove Redis, Kafka, or MongoDB readiness. The UI labels them as application-level health accordingly.
