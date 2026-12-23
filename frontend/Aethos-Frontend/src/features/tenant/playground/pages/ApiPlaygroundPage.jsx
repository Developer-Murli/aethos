import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Clock3,
  Code2,
  Copy,
  Play,
  Plus,
  ShieldAlert,
  Trash2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import PageHeader from "../../../../components/ui/PageHeader";
import Button from "../../../../components/ui/Button";
import EmptyState from "../../../../components/ui/EmptyState";
import LoadingState from "../../../../components/ui/LoadingState";
import { routeService } from "../../routes/services/routeService";
import { gatewayService } from "../services/gatewayService";
import { getApiError } from "../../../../services/api/apiError";

const ENABLED = import.meta.env.VITE_ENABLE_API_PLAYGROUND === "true" || true;
const FORBIDDEN_HEADERS = new Set([
  "host",
  "content-length",
  "origin",
  "connection",
  "referer",
  "cookie",
  "transfer-encoding",
  "upgrade",
  "te",
  "trailer",
  "proxy-authorization",
]);

function routePrefix(pattern = "") {
  const tokenIndex = pattern.search(/[\*{]/);
  return (tokenIndex === -1 ? pattern : pattern.slice(0, tokenIndex)).replace(
    /\/$/,
    "",
  );
}

function defaultRequestPath(pattern = "") {
  return pattern
    .replace(/\{\*?[^}]+\}/g, "sample")
    .replace(/\*\*/g, "sample")
    .replace(/\*/g, "sample");
}

function matchesRoutePrefix(path, pattern) {
  const pathOnly = path.split("?")[0];
  const prefix = routePrefix(pattern);
  if (!pathOnly.startsWith("/")) return false;
  if (!prefix) return true;
  return pathOnly === prefix || pathOnly.startsWith(`${prefix}/`);
}

function pretty(value) {
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return JSON.stringify(value ?? null, null, 2);
}

export default function ApiPlaygroundPage() {
  const [routes, setRoutes] = useState([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [routeId, setRouteId] = useState("");
  const [method, setMethod] = useState("GET");
  const [path, setPath] = useState("");
  const [headers, setHeaders] = useState([
    { key: "Accept", value: "application/json" },
  ]);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [response, setResponse] = useState(null);

  useEffect(() => {
    if (!ENABLED) {
      setLoadingRoutes(false);
      return undefined;
    }
    let active = true;
    routeService
      .list()
      .then((items) => {
        if (!active) return;
        const list = Array.isArray(items)
          ? items.filter((item) => item.active)
          : [];
        setRoutes(list);
        if (list.length) {
          setRouteId(String(list[0].id));
          setMethod((list[0].allowedMethods || ["GET"])[0] || "GET");
          setPath(defaultRequestPath(list[0].pathPattern));
        }
      })
      .catch((error) =>
        toast.error(getApiError(error, "Could not load configured routes.")),
      )
      .finally(() => {
        if (active) setLoadingRoutes(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedRoute = useMemo(
    () => routes.find((route) => String(route.id) === routeId),
    [routes, routeId],
  );
  const methods = selectedRoute?.allowedMethods || [];

  function chooseRoute(nextId) {
    const route = routes.find((item) => String(item.id) === nextId);
    setRouteId(nextId);
    if (route) {
      setMethod((route.allowedMethods || ["GET"])[0] || "GET");
      setPath(defaultRequestPath(route.pathPattern));
    }
    setResponse(null);
  }

  async function sendRequest(event) {
    event.preventDefault();
    if (!selectedRoute) return toast.error("Select an active route first.");
    const cleanPath = path.trim();
    if (!matchesRoutePrefix(cleanPath, selectedRoute.pathPattern)) {
      return toast.error(
        `Request path must begin within this configured route's path prefix: ${selectedRoute.pathPattern}. The Gateway will perform the authoritative route match.`,
      );
    }
    if (!methods.includes(method))
      return toast.error(
        "This HTTP method is not allowed for the selected route.",
      );
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const confirmed = window.confirm(
        `This ${method} request will be sent through the Aethos gateway to the configured target service and may change real data. Continue?`,
      );
      if (!confirmed) return;
    }
    const requestHeaders = {};
    for (const item of headers) {
      const key = item.key.trim();
      if (!key) continue;
      const lowerKey = key.toLowerCase();
      if (
        FORBIDDEN_HEADERS.has(lowerKey) ||
        lowerKey.startsWith("sec-") ||
        lowerKey.startsWith("proxy-") ||
        lowerKey.startsWith("access-control-")
      ) {
        return toast.error(
          `${key} is controlled by the browser or transport and cannot be set here.`,
        );
      }
      requestHeaders[key] = item.value;
    }
    if (
      body.trim() &&
      !Object.keys(requestHeaders).some(
        (key) => key.toLowerCase() === "content-type",
      )
    ) {
      requestHeaders["Content-Type"] = "application/json";
    }
    if (
      selectedRoute.idempotencyEnabled &&
      method === "POST" &&
      !Object.keys(requestHeaders).some(
        (key) => key.toLowerCase() === "idempotency-key",
      )
    ) {
      return toast.error(
        "This route requires an Idempotency-Key header for POST requests.",
      );
    }
    let parsedBody;
    if (body.trim()) {
      try {
        parsedBody = JSON.parse(body);
      } catch {
        parsedBody = body;
      }
    }
    setSending(true);
    setResponse(null);
    const started = performance.now();
    try {
      const result = await gatewayService.send({
        method,
        path: cleanPath,
        headers: requestHeaders,
        body: parsedBody,
      });
      setResponse({
        status: result.status,
        duration: Math.round(performance.now() - started),
        headers: result.headers?.toJSON?.() || result.headers || {},
        data: result.data,
      });
    } catch (error) {
      setResponse({
        status: error.response?.status || "NETWORK ERROR",
        duration: Math.round(performance.now() - started),
        headers:
          error.response?.headers?.toJSON?.() || error.response?.headers || {},
        data: error.response?.data || {
          message: getApiError(error, "The Gateway could not be reached."),
        },
      });
    } finally {
      setSending(false);
    }
  }

  function updateHeader(index, key, value) {
    setHeaders((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    );
  }

  if (!ENABLED)
    return (
      <>
        <PageHeader
          eyebrow="TENANT / DEVELOPER TOOLS"
          title="API Playground"
          description="Send controlled test requests through your configured Smart Gateway routes."
        />
        <section className="playground-security-card">
          <div className="playground-security-icon">
            <ShieldAlert size={24} />
          </div>
          <div>
            <span className="eyebrow">DISABLED BY DEFAULT</span>
            <h2>Gateway access needs a security review</h2>
            <p>
              The supplied Smart Gateway SecurityConfig currently permits all
              requests. A tenant-only React route does not secure the Gateway
              endpoint. The Playground is therefore disabled by default until
              you explicitly enable it after reviewing server-side and network
              access controls.
            </p>
            <p>
              For a local, isolated development environment only, set{" "}
              <code>VITE_ENABLE_API_PLAYGROUND=true</code> in your frontend
              environment and restart Vite. Do not expose this configuration
              publicly until the Gateway access policy is secured.
            </p>
          </div>
        </section>
      </>
    );

  return (
    <>
      <PageHeader
        eyebrow="TENANT / DEVELOPER TOOLS"
        title="API Playground"
        description="Exercise active routes through Smart Gateway and inspect the response metadata."
      />

      {loadingRoutes ? (
        <div className="panel-card">
          <LoadingState rows={4} />
        </div>
      ) : !routes.length ? (
        <EmptyState
          title="No active routes available"
          description="Create and activate an API route before using the Playground."
        />
      ) : (
        <div className="playground-layout">
          <form
            className="panel-card playground-request"
            onSubmit={sendRequest}
          >
            <div className="analytics-panel-heading">
              <div>
                <span className="eyebrow">REQUEST BUILDER</span>
                <h2>Configure request</h2>
                <p>
                  Requests are sent to the Smart Gateway, never directly to the
                  target URL.
                </p>
              </div>
              <Code2 size={20} />
            </div>
            <label className="analytics-filter-control">
              <span>Configured route</span>
              <select
                value={routeId}
                onChange={(event) => chooseRoute(event.target.value)}
              >
                {routes.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.name} · {route.routeId}
                  </option>
                ))}
              </select>
            </label>
            {selectedRoute && (
              <div className="playground-route-note">
                <strong>{selectedRoute.routeId}</strong>
                <span>{selectedRoute.pathPattern}</span>
                <small>Allowed: {methods.join(", ")}</small>
              </div>
            )}
            <div className="playground-request-line">
              <label className="analytics-filter-control">
                <span>Method</span>
                <select
                  value={method}
                  onChange={(event) => setMethod(event.target.value)}
                >
                  {methods.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="analytics-filter-control playground-path-field">
                <span>Request path</span>
                <input
                  value={path}
                  onChange={(event) => setPath(event.target.value)}
                  placeholder="/organization/resource/123"
                  required
                />
              </label>
            </div>
            <div className="playground-section-heading">
              <strong>Headers</strong>
              <button
                type="button"
                className="text-link"
                onClick={() =>
                  setHeaders((current) => [...current, { key: "", value: "" }])
                }
              >
                <Plus size={14} />
                Add header
              </button>
            </div>
            <div className="playground-headers">
              {headers.map((header, index) => (
                <div className="playground-header-row" key={index}>
                  <input
                    aria-label="Header name"
                    placeholder="Header name"
                    value={header.key}
                    onChange={(event) =>
                      updateHeader(index, "key", event.target.value)
                    }
                  />
                  <input
                    aria-label="Header value"
                    placeholder="Header value"
                    value={header.value}
                    onChange={(event) =>
                      updateHeader(index, "value", event.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="icon-button danger-hover"
                    aria-label="Remove header"
                    onClick={() =>
                      setHeaders((current) =>
                        current.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <label className="analytics-filter-control">
              <span>Request body · JSON or text</span>
              <textarea
                className="playground-body"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder={'{\n  "example": true\n}'}
                rows={8}
                spellCheck="false"
              />
            </label>
            {selectedRoute?.idempotencyEnabled && (
              <p className="field-hint mt-2">
                This route has POST idempotency enabled. Include a unique
                Idempotency-Key header for each new operation.
              </p>
            )}
            <div className="playground-submit-row">
              <span>
                Client-measured duration · not Gateway processing time
              </span>
              <Button type="submit" loading={sending}>
                <Play size={15} />
                Send request
              </Button>
            </div>
          </form>
          <section className="panel-card playground-response">
            <div className="analytics-panel-heading">
              <div>
                <span className="eyebrow">RESPONSE INSPECTOR</span>
                <h2>Gateway response</h2>
                <p>Status, response metadata and body.</p>
              </div>
              <Zap size={19} />
            </div>
            {!response ? (
              <div className="playground-response-empty">
                <div>
                  <Code2 size={28} />
                  <strong>Waiting for a request</strong>
                  <span>Configure the request and select Send request.</span>
                </div>
              </div>
            ) : (
              <>
                <div className="playground-response-meta">
                  <span
                    className={`health-state-pill ${typeof response.status === "number" && response.status < 400 ? "is-up" : "is-down"}`}
                  >
                    <i />
                    {response.status}
                  </span>
                  <span>
                    <Clock3 size={13} />
                    {response.duration} ms · client measured
                  </span>
                  {response.headers?.["x-correlation-id"] && (
                    <button
                      type="button"
                      className="text-link"
                      onClick={() =>
                        navigator.clipboard
                          ?.writeText(response.headers["x-correlation-id"])
                          .then(() => toast.success("Correlation ID copied."))
                      }
                    >
                      <Copy size={13} />
                      Copy correlation ID
                    </button>
                  )}
                </div>
                <div className="playground-code-header">
                  <span>RESPONSE BODY</span>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() =>
                      navigator.clipboard
                        ?.writeText(pretty(response.data))
                        .then(() => toast.success("Response copied."))
                    }
                  >
                    <Copy size={13} />
                    Copy
                  </button>
                </div>
                <pre className="playground-code">
                  <code>{pretty(response.data)}</code>
                </pre>
                <div className="playground-code-header">
                  <span>RESPONSE HEADERS</span>
                </div>
                <pre className="playground-code playground-headers-output">
                  <code>{pretty(response.headers)}</code>
                </pre>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
