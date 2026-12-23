import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  Clock3,
  Edit3,
  Eye,
  ExternalLink,
  FileClock,
  Filter,
  Network,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import PageHeader from "../../../../components/ui/PageHeader";
import Button from "../../../../components/ui/Button";
import Modal from "../../../../components/ui/Modal";
import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import StatusBadge from "../../../../components/ui/StatusBadge";
import LoadingState from "../../../../components/ui/LoadingState";
import EmptyState from "../../../../components/ui/EmptyState";
import ErrorState from "../../../../components/ui/ErrorState";
import {
  FormField,
  TextInput,
  SelectInput,
} from "../../../../components/ui/FormField";
import { routeService } from "../services/routeService";
import { tenantOrganizationService } from "../../organization/services/tenantOrganizationService";
import { formatDate } from "../../../../utils/formatDate";
import { getApiError } from "../../../../services/api/apiError";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"];
const newRoute = {
  routeId: "",
  name: "",
  pathPattern: "",
  targetBaseUrl: "http://localhost:8093",
  targetPathPrefix: "/",
  requestsPerMinute: "100",
  responseTimeoutMs: "3000",
  idempotencyEnabled: false,
  active: true,
  allowedMethods: ["GET", "POST"],
  headerRules: [],
};

function RouteForm({ initial, slug, onSubmit, onCancel, saving, editing }) {
  const [form, setForm] = useState(initial || newRoute);
  const [localError, setLocalError] = useState("");
  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));
  const toggleMethod = (method) =>
    update(
      "allowedMethods",
      form.allowedMethods.includes(method)
        ? form.allowedMethods.filter((item) => item !== method)
        : [...form.allowedMethods, method],
    );
  const updateRule = (index, key, value) =>
    update(
      "headerRules",
      form.headerRules.map((rule, itemIndex) =>
        itemIndex === index ? { ...rule, [key]: value } : rule,
      ),
    );
  const removeRule = (index) =>
    update(
      "headerRules",
      form.headerRules.filter((_, itemIndex) => itemIndex !== index),
    );
  const addRule = () =>
    update("headerRules", [
      ...form.headerRules,
      { direction: "REQUEST", action: "ADD", headerName: "", headerValue: "" },
    ]);

  function submit(event) {
    event.preventDefault();
    setLocalError("");
    if (
      !form.routeId.trim() ||
      !form.name.trim() ||
      !form.pathPattern.trim() ||
      !form.targetBaseUrl.trim() ||
      !form.targetPathPrefix.trim()
    )
      return setLocalError("Complete all required route fields.");
    if (!editing && !/^[a-zA-Z0-9_-]+$/.test(form.routeId.trim()))
      return setLocalError(
        "Route ID can contain letters, numbers, underscores and hyphens.",
      );
    if (slug && !form.pathPattern.startsWith(`/${slug}/`))
      return setLocalError(`Path pattern must start with /${slug}/`);
    try {
      const url = new URL(form.targetBaseUrl);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error();
    } catch {
      return setLocalError(
        "Target base URL must be a valid HTTP or HTTPS URL.",
      );
    }
    if (!form.targetPathPrefix.startsWith("/"))
      return setLocalError("Target path prefix must start with /.");
    if (!form.allowedMethods.length)
      return setLocalError("Choose at least one allowed HTTP method.");
    if (Number(form.responseTimeoutMs) < 1)
      return setLocalError("Response timeout must be at least 1 ms.");
    if (form.requestsPerMinute !== "" && Number(form.requestsPerMinute) < 1)
      return setLocalError(
        "Requests per minute must be at least 1, or leave it empty.",
      );
    for (const rule of form.headerRules) {
      if (!rule.headerName.trim())
        return setLocalError("Every header rule needs a header name.");
      if (rule.action === "ADD" && !rule.headerValue.trim())
        return setLocalError("ADD header rules require a header value.");
    }
    onSubmit({
      routeId: form.routeId.trim(),
      name: form.name.trim(),
      pathPattern: form.pathPattern.trim(),
      targetBaseUrl: form.targetBaseUrl.trim().replace(/\/$/, ""),
      targetPathPrefix: form.targetPathPrefix.trim(),
      requestsPerMinute:
        form.requestsPerMinute === "" ? null : Number(form.requestsPerMinute),
      responseTimeoutMs: Number(form.responseTimeoutMs),
      idempotencyEnabled: Boolean(form.idempotencyEnabled),
      active: Boolean(form.active),
      allowedMethods: form.allowedMethods,
      headerRules: form.headerRules.map((rule) => ({
        direction: rule.direction,
        action: rule.action,
        headerName: rule.headerName.trim(),
        headerValue:
          rule.action === "REMOVE"
            ? rule.headerValue || ""
            : rule.headerValue.trim(),
      })),
    });
  }

  return (
    <form className="route-form" onSubmit={submit}>
      <div className="form-section">
        <div className="form-section-heading">
          <span className="form-step">01</span>
          <div>
            <h3>Route identity</h3>
            <p>How clients address this route in Aethos.</p>
          </div>
        </div>
        <div className="form-grid">
          <FormField
            label="Route ID"
            hint={
              editing
                ? "Route ID is immutable after creation."
                : "Unique within this organization."
            }
          >
            <TextInput
              value={form.routeId}
              disabled={editing}
              onChange={(event) => update("routeId", event.target.value)}
              placeholder="orders"
              required
            />
          </FormField>
          <FormField label="Display name">
            <TextInput
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="FoodFast Orders API"
              required
            />
          </FormField>
          <FormField
            label="Path pattern"
            hint={
              slug
                ? `Must start with /${slug}/`
                : "Tenant-scoped incoming path."
            }
            className="field-span-2"
          >
            <TextInput
              value={form.pathPattern}
              onChange={(event) => update("pathPattern", event.target.value)}
              placeholder={`/${slug || "your-org"}/orders/**`}
              required
            />
          </FormField>
        </div>
      </div>
      <div className="form-section">
        <div className="form-section-heading">
          <span className="form-step">02</span>
          <div>
            <h3>Upstream target</h3>
            <p>Where the Smart Gateway forwards matching requests.</p>
          </div>
        </div>
        <div className="form-grid">
          <FormField label="Target base URL">
            <TextInput
              value={form.targetBaseUrl}
              onChange={(event) => update("targetBaseUrl", event.target.value)}
              placeholder="http://localhost:8093"
              required
            />
          </FormField>
          <FormField label="Target path prefix">
            <TextInput
              value={form.targetPathPrefix}
              onChange={(event) =>
                update("targetPathPrefix", event.target.value)
              }
              placeholder="/orders"
              required
            />
          </FormField>
        </div>
      </div>
      <div className="form-section">
        <div className="form-section-heading">
          <span className="form-step">03</span>
          <div>
            <h3>Traffic policies</h3>
            <p>
              Set the basic protection and response behavior for this route.
            </p>
          </div>
        </div>
        <div className="form-grid">
          <FormField
            label="Requests per minute"
            hint="Optional. Leave empty to omit a route-level limit."
          >
            <TextInput
              type="number"
              min="1"
              value={form.requestsPerMinute}
              onChange={(event) =>
                update("requestsPerMinute", event.target.value)
              }
              placeholder="100"
            />
          </FormField>
          <FormField label="Response timeout (ms)">
            <TextInput
              type="number"
              min="1"
              value={form.responseTimeoutMs}
              onChange={(event) =>
                update("responseTimeoutMs", event.target.value)
              }
              required
            />
          </FormField>
        </div>
        <div className="method-picker">
          <span className="form-label">Allowed HTTP methods</span>
          <div className="method-options">
            {METHODS.map((method) => (
              <label
                key={method}
                className={`method-option ${form.allowedMethods.includes(method) ? "method-selected" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={form.allowedMethods.includes(method)}
                  onChange={() => toggleMethod(method)}
                />
                <span>{method}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="toggle-row">
          <div>
            <strong>Idempotency support</strong>
            <small>
              Applies to POST requests. Clients must send an Idempotency-Key
              header.
            </small>
          </div>
          <button
            type="button"
            className={`switch ${form.idempotencyEnabled ? "switch-on" : ""}`}
            onClick={() =>
              update("idempotencyEnabled", !form.idempotencyEnabled)
            }
            aria-pressed={form.idempotencyEnabled}
          >
            <span />
          </button>
        </div>
        <div className="toggle-row">
          <div>
            <strong>Route active</strong>
            <small>Active routes are eligible for gateway configuration.</small>
          </div>
          <button
            type="button"
            className={`switch ${form.active ? "switch-on" : ""}`}
            onClick={() => update("active", !form.active)}
            aria-pressed={form.active}
          >
            <span />
          </button>
        </div>
      </div>
      <div className="form-section">
        <div className="form-section-heading">
          <span className="form-step">04</span>
          <div>
            <h3>Header transformation rules</h3>
            <p>Optional request or response header actions.</p>
          </div>
          <Button type="button" size="sm" variant="secondary" onClick={addRule}>
            <Plus size={14} />
            Add rule
          </Button>
        </div>
        {form.headerRules.length ? (
          <div className="header-rule-list">
            {form.headerRules.map((rule, index) => (
              <div className="header-rule-card" key={index}>
                <div className="header-rule-title">
                  <span>RULE {String(index + 1).padStart(2, "0")}</span>
                  <button
                    type="button"
                    className="icon-button danger-hover"
                    onClick={() => removeRule(index)}
                    aria-label="Remove header rule"
                  >
                    <X size={15} />
                  </button>
                </div>
                <div className="form-grid">
                  <FormField label="Direction">
                    <SelectInput
                      value={rule.direction}
                      onChange={(event) =>
                        updateRule(index, "direction", event.target.value)
                      }
                    >
                      <option value="REQUEST">Request</option>
                      <option value="RESPONSE">Response</option>
                    </SelectInput>
                  </FormField>
                  <FormField label="Action">
                    <SelectInput
                      value={rule.action}
                      onChange={(event) =>
                        updateRule(index, "action", event.target.value)
                      }
                    >
                      <option value="ADD">Add / replace</option>
                      <option value="REMOVE">Remove</option>
                    </SelectInput>
                  </FormField>
                  <FormField label="Header name">
                    <TextInput
                      value={rule.headerName}
                      onChange={(event) =>
                        updateRule(index, "headerName", event.target.value)
                      }
                      placeholder="X-Request-Source"
                      required
                    />
                  </FormField>
                  <FormField
                    label="Header value"
                    hint={
                      rule.action === "REMOVE"
                        ? "Value is ignored for REMOVE."
                        : "Required when action is ADD."
                    }
                  >
                    <TextInput
                      value={rule.headerValue}
                      onChange={(event) =>
                        updateRule(index, "headerValue", event.target.value)
                      }
                      placeholder="aethos"
                      disabled={rule.action === "REMOVE"}
                    />
                  </FormField>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="header-empty">
            <ShieldCheck size={18} />
            <span>No header transformations configured. This is optional.</span>
          </div>
        )}
      </div>
      {localError && <div className="form-error-banner">{localError}</div>}
      <div className="modal-actions route-form-actions">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {editing ? "Save route changes" : "Create API route"}
        </Button>
      </div>
    </form>
  );
}

export default function RoutesPage() {
  const [routes, setRoutes] = useState([]);
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);
  const [routesError, setRoutesError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  async function load() {
    setLoading(true);
    const results = await Promise.allSettled([
      routeService.list(),
      tenantOrganizationService.getOwn(),
    ]);
    if (results[0].status === "fulfilled") {
      setRoutes(results[0].value);
      setRoutesError("");
    } else {
      const message = getApiError(results[0].reason);
      setRoutesError(message);
      toast.error(message);
    }
    if (results[1].status === "fulfilled") setOrganization(results[1].value);
    else toast.error(getApiError(results[1].reason));
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      routes.filter((route) => {
        const query = search.toLowerCase();
        const matchesQuery =
          !query ||
          [
            route.name,
            route.routeId,
            route.pathPattern,
            route.targetBaseUrl,
          ].some((value) =>
            String(value || "")
              .toLowerCase()
              .includes(query),
          );
        return (
          matchesQuery &&
          (filter === "ALL" ||
            (filter === "ACTIVE" ? route.active : !route.active))
        );
      }),
    [routes, search, filter],
  );

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(route) {
    setEditing({
      ...route,
      requestsPerMinute: route.requestsPerMinute ?? "",
      responseTimeoutMs: String(route.responseTimeoutMs ?? 3000),
      allowedMethods: route.allowedMethods || [],
      headerRules: (route.headerRules || []).map((rule) => ({
        direction: rule.direction,
        action: rule.action,
        headerName: rule.headerName,
        headerValue: rule.headerValue || "",
      })),
    });
    setFormOpen(true);
  }

  async function saveRoute(payload) {
    setSaving(true);
    try {
      if (editing) {
        await routeService.update(editing.id, payload);
        toast.success(
          "Route configuration updated. A new version was recorded.",
        );
      } else {
        await routeService.create(payload);
        toast.success("API route created.");
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(route) {
    setBusyId(route.id);
    try {
      await routeService.changeStatus(route.id, !route.active);
      toast.success(`Route ${!route.active ? "activated" : "deactivated"}.`);
      await load();
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteRoute() {
    setDeleting(true);
    try {
      await routeService.remove(deleteTarget.id);
      toast.success(
        "Route deleted. Its final configuration version was recorded.",
      );
      setDeleteTarget(null);
      await load();
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="TENANT ADMIN / ROUTING"
        title="API routes"
        description="Define the paths, upstream services and traffic policies managed by your gateway."
        actions={
          <Button onClick={openCreate}>
            <Plus size={16} />
            New route
          </Button>
        }
      />
      <div className="route-summary-row">
        <div className="route-summary-card">
          <span className="route-summary-icon summary-blue">
            <Network size={17} />
          </span>
          <div>
            <strong>{routes.length}</strong>
            <small>Total routes</small>
          </div>
        </div>
        <div className="route-summary-card">
          <span className="route-summary-icon summary-green">
            <Activity size={17} />
          </span>
          <div>
            <strong>{routes.filter((route) => route.active).length}</strong>
            <small>Active</small>
          </div>
        </div>
        <div className="route-summary-card">
          <span className="route-summary-icon summary-amber">
            <Clock3 size={17} />
          </span>
          <div>
            <strong>{routes.filter((route) => !route.active).length}</strong>
            <small>Inactive</small>
          </div>
        </div>
        <div className="route-namespace">
          <span>YOUR NAMESPACE</span>
          <code>/{organization?.slug || "…"}/</code>
        </div>
      </div>
      <section className="panel-card list-panel">
        <div className="table-toolbar">
          <div className="table-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search routes, paths or upstream targets…"
            />
          </div>
          <div className="toolbar-filters">
            <Filter size={15} />
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="ALL">All routes</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <ChevronDown size={14} />
          </div>
        </div>
        {loading ? (
          <LoadingState rows={5} />
        ) : routesError ? (
          <ErrorState description={routesError} onRetry={load} />
        ) : filtered.length ? (
          <div className="table-wrap">
            <table className="data-table route-table">
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Upstream target</th>
                  <th>Methods</th>
                  <th>Policy</th>
                  <th>Status</th>
                  <th>Version</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((route) => (
                  <tr key={route.id}>
                    <td>
                      <div className="route-cell">
                        <div className="route-cell-icon">
                          <Network size={16} />
                        </div>
                        <div>
                          <strong>{route.name}</strong>
                          <small>
                            <code>{route.pathPattern}</code>
                          </small>
                          <small className="route-id-label">
                            ID: {route.routeId}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="target-cell">
                        <code>{route.targetBaseUrl}</code>
                        <span>{route.targetPathPrefix}</span>
                        <a
                          href={route.targetBaseUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open upstream base URL"
                        >
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    </td>
                    <td>
                      <div className="method-chips">
                        {(route.allowedMethods || [])
                          .slice(0, 3)
                          .map((method) => (
                            <span key={method}>{method}</span>
                          ))}
                        {(route.allowedMethods || []).length > 3 && (
                          <span>+{route.allowedMethods.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="policy-cell">
                        <strong>
                          {route.requestsPerMinute ?? "—"}{" "}
                          <small>req/min</small>
                        </strong>
                        <span>
                          <Clock3 size={12} /> {route.responseTimeoutMs} ms
                        </span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge active={route.active} />
                    </td>
                    <td>
                      <span className="version-chip">
                        v{route.configurationVersion}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link
                          className="icon-button"
                          title="View route details"
                          to={`/tenant/routes/${route.id}`}
                        >
                          <Eye size={15} />
                        </Link>
                        <button
                          className="icon-button"
                          title="Edit route"
                          onClick={() => openEdit(route)}
                        >
                          <Edit3 size={15} />
                        </button>
                        <Link
                          className="icon-button"
                          title="Configuration history"
                          to={`/tenant/routes/${encodeURIComponent(route.routeId)}/versions`}
                        >
                          <FileClock size={15} />
                        </Link>
                        <button
                          className={`icon-button ${route.active ? "danger-hover" : "success-hover"}`}
                          title={
                            route.active ? "Deactivate route" : "Activate route"
                          }
                          disabled={busyId === route.id}
                          onClick={() => toggleActive(route)}
                        >
                          {route.active ? (
                            <ArrowDownRight size={16} />
                          ) : (
                            <ArrowUpRight size={16} />
                          )}
                        </button>
                        <button
                          className="icon-button danger-hover"
                          title="Delete route"
                          onClick={() => setDeleteTarget(route)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={
              routes.length
                ? "No matching routes"
                : "Your route catalog is empty"
            }
            description={
              routes.length
                ? "Change your search or status filter."
                : "Create your first route to begin mapping client traffic to an upstream service."
            }
            action={
              !routes.length && (
                <Button onClick={openCreate}>
                  <Plus size={15} />
                  Create API route
                </Button>
              )
            }
          />
        )}
        <div className="table-footer">
          <span>
            Showing {filtered.length} of {routes.length} routes
          </span>
          <span>Route changes create configuration versions automatically</span>
        </div>
      </section>
      <div className="route-hint">
        <ShieldCheck size={16} />
        <span>
          Tenant isolation is enforced by the backend using the organization ID
          inside your JWT. The UI only displays your tenant’s route records.
        </span>
      </div>

      <Modal
        open={formOpen}
        onClose={() => {
          if (!saving) {
            setFormOpen(false);
            setEditing(null);
          }
        }}
        title={editing ? "Edit API route" : "Create API route"}
        description="Configure the incoming path, upstream destination and route-level policies."
        size="lg"
      >
        <RouteForm
          key={editing?.id || "new"}
          initial={editing || newRoute}
          slug={organization?.slug}
          onSubmit={saveRoute}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          saving={saving}
          editing={Boolean(editing)}
        />
      </Modal>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteRoute}
        loading={deleting}
        title="Delete API route?"
        description={`“${deleteTarget?.name}” will be permanently deleted. The service records a final DELETED configuration version and an audit event first.`}
        confirmLabel="Delete route"
      />
    </>
  );
}
