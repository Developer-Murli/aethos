import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Clock3,
  Filter,
  RefreshCw,
  ShieldAlert,
  Timer,
  Zap,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import PageHeader from "../../../components/ui/PageHeader";
import StatCard from "../../../components/ui/StatCard";
import Button from "../../../components/ui/Button";
import LoadingState from "../../../components/ui/LoadingState";
import ErrorState from "../../../components/ui/ErrorState";
import EmptyState from "../../../components/ui/EmptyState";
import { useAuth } from "../../../hooks/useAuth";
import { organizationService } from "../../platform/organizations/services/organizationService";
import { analyticsService } from "../services/analyticsService";
import {
  buildDateWindow,
  formatCount,
  formatDuration,
  outcomeColor,
  toLocalDateInput,
} from "../utils/analyticsFormatters";
import { getApiError } from "../../../services/api/apiError";

function OutcomeBreakdown({ outcomes }) {
  const total = outcomes.reduce(
    (sum, item) => sum + Number(item.count || 0),
    0,
  );
  let cursor = 0;
  const stops = outcomes.map((item) => {
    const value = total ? (Number(item.count || 0) / total) * 100 : 0;
    const stop = `${outcomeColor(item.outcome)} ${cursor}% ${cursor + value}%`;
    cursor += value;
    return stop;
  });
  const gradient = stops.length
    ? `conic-gradient(${stops.join(", ")})`
    : "conic-gradient(var(--gk-border) 0 100%)";

  if (!outcomes.length) {
    return (
      <EmptyState
        title="No outcome data"
        description="No Gateway access events were recorded in this reporting window."
      />
    );
  }

  return (
    <div className="analytics-outcome-layout">
      <div className="analytics-donut" style={{ background: gradient }}>
        <div className="analytics-donut-center">
          <strong>{formatCount(total)}</strong>
          <span>events</span>
        </div>
      </div>
      <div className="analytics-legend">
        {outcomes.map((item) => (
          <div className="analytics-legend-row" key={item.outcome}>
            <span
              className="analytics-legend-dot"
              style={{ background: outcomeColor(item.outcome) }}
            />
            <span className="analytics-legend-label">
              {String(item.outcome || "UNKNOWN").replaceAll("_", " ")}
            </span>
            <strong>{formatCount(item.count)}</strong>
            <small>
              {total
                ? `${((Number(item.count || 0) / total) * 100).toFixed(1)}%`
                : "0%"}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}

function Metric({ label, value, hint, icon: Icon, tone = "blue" }) {
  return (
    <StatCard
      label={label}
      value={value}
      detail={hint}
      icon={Icon}
      tone={tone}
    />
  );
}

export default function AnalyticsPage() {
  const { isPlatformAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedOrganizationId = searchParams.get("organizationId") || "";
  const initialOrganizationId =
    isPlatformAdmin &&
    /^\d+$/.test(requestedOrganizationId) &&
    Number(requestedOrganizationId) > 0
      ? requestedOrganizationId
      : "";
  const [organizations, setOrganizations] = useState([]);
  const [organizationId, setOrganizationId] = useState(initialOrganizationId);
  const [preset, setPreset] = useState("24h");
  const [customFrom, setCustomFrom] = useState(() =>
    toLocalDateInput(Date.now() - 86400000),
  );
  const [customTo, setCustomTo] = useState(() => toLocalDateInput(Date.now()));
  const [appliedCustomFrom, setAppliedCustomFrom] = useState(() =>
    toLocalDateInput(Date.now() - 86400000),
  );
  const [appliedCustomTo, setAppliedCustomTo] = useState(() =>
    toLocalDateInput(Date.now()),
  );
  const [summary, setSummary] = useState(null);
  const [outcomes, setOutcomes] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [windowParams, setWindowParams] = useState(() =>
    buildDateWindow("24h"),
  );

  useEffect(() => {
    if (!isPlatformAdmin) return undefined;
    let active = true;
    organizationService
      .list()
      .then((items) => {
        if (active) setOrganizations(Array.isArray(items) ? items : []);
      })
      .catch((requestError) => {
        if (active)
          toast.error(
            `Could not load organization filters: ${getApiError(requestError)}`,
          );
      });
    return () => {
      active = false;
    };
  }, [isPlatformAdmin]);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setSummary(null);
        setOutcomes([]);
        setRoutes([]);
      }
      setError("");
      let range;
      try {
        range = buildDateWindow(preset, appliedCustomFrom, appliedCustomTo);
      } catch (rangeError) {
        setError(rangeError.message);
        setLoading(false);
        setRefreshing(false);
        return;
      }
      setWindowParams(range);
      const validOrganizationId =
        /^\d+$/.test(organizationId) && Number(organizationId) > 0;
      const params = {
        ...range,
        ...(isPlatformAdmin && validOrganizationId ? { organizationId } : {}),
      };
      const shouldLoadRoutes = !isPlatformAdmin || validOrganizationId;
      const results = await Promise.allSettled([
        analyticsService.summary(params),
        analyticsService.outcomes(params),
        shouldLoadRoutes
          ? analyticsService.routes({ ...params, limit: 10 })
          : Promise.resolve(null),
      ]);
      if (results[0].status === "fulfilled") setSummary(results[0].value);
      else
        setError(
          getApiError(results[0].reason, "Analytics summary is unavailable."),
        );
      if (results[1].status === "fulfilled")
        setOutcomes(Array.isArray(results[1].value) ? results[1].value : []);
      else
        toast.error(
          `Could not load outcome statistics: ${getApiError(results[1].reason)}`,
        );
      if (results[2].status === "fulfilled") {
        setRoutes(Array.isArray(results[2].value) ? results[2].value : []);
      } else {
        setRoutes([]);
        toast.error(
          `Could not load route performance: ${getApiError(results[2].reason)}`,
        );
      }
      setLoading(false);
      setRefreshing(false);
    },
    [
      preset,
      appliedCustomFrom,
      appliedCustomTo,
      isPlatformAdmin,
      organizationId,
    ],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (organizationId) next.set("organizationId", organizationId);
        else next.delete("organizationId");
        return next;
      },
      { replace: true },
    );
  }, [organizationId, setSearchParams]);

  const successRate = useMemo(() => {
    const total = Number(summary?.totalRequests || 0);
    return total
      ? `${((Number(summary.successful || 0) / total) * 100).toFixed(1)}%`
      : "—";
  }, [summary]);
  const title = isPlatformAdmin ? "Platform analytics" : "Traffic analytics";
  const description = isPlatformAdmin
    ? "Understand Gateway traffic across the platform or focus on one organization."
    : "Understand request outcomes and route performance for your organization.";

  return (
    <>
      <PageHeader
        eyebrow={
          isPlatformAdmin ? "PLATFORM / ANALYTICS" : "TENANT / ANALYTICS"
        }
        title={title}
        description={description}
        actions={
          <Button
            variant="secondary"
            loading={refreshing}
            onClick={() => load({ silent: true })}
          >
            <RefreshCw size={15} />
            Refresh
          </Button>
        }
      />

      <section className="panel-card analytics-filter-panel">
        <div className="analytics-filter-heading">
          <div>
            <Filter size={16} />
            <strong>Reporting window</strong>
          </div>
          <span>Maximum range: 31 days</span>
        </div>
        <div className="analytics-filters">
          {isPlatformAdmin && (
            <label className="analytics-filter-control">
              <span>Organization</span>
              <select
                value={organizationId}
                onChange={(event) => setOrganizationId(event.target.value)}
              >
                <option value="">All organizations</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name} · #{organization.id}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="analytics-filter-control">
            <span>Date range</span>
            <select
              value={preset}
              onChange={(event) => setPreset(event.target.value)}
            >
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="custom">Custom range</option>
            </select>
          </label>
          {preset === "custom" && (
            <>
              <label className="analytics-filter-control">
                <span>From</span>
                <input
                  type="date"
                  value={customFrom}
                  max={customTo || undefined}
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
              </label>
              <label className="analytics-filter-control">
                <span>To</span>
                <input
                  type="date"
                  value={customTo}
                  min={customFrom || undefined}
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </label>
              <Button
                onClick={() => {
                  setAppliedCustomFrom(customFrom);
                  setAppliedCustomTo(customTo);
                }}
              >
                <Filter size={14} />
                Apply
              </Button>
            </>
          )}
        </div>
        <div className="analytics-window-note">
          <Clock3 size={13} />
          {windowParams.from
            ? `${new Date(windowParams.from).toLocaleString()} — ${new Date(windowParams.to).toLocaleString()}`
            : "Select a reporting window."}
        </div>
      </section>

      {error && !summary ? (
        <ErrorState description={error} onRetry={() => load()} />
      ) : null}
      {loading && !summary ? (
        <div className="panel-card">
          <LoadingState rows={5} />
        </div>
      ) : summary ? (
        <>
          <div className="stats-grid analytics-metrics-grid">
            <Metric
              label="Total requests"
              value={formatCount(summary.totalRequests)}
              hint="Recorded Gateway access events"
              icon={Activity}
              tone="blue"
            />
            <Metric
              label="Success rate"
              value={successRate}
              hint={`${formatCount(summary.successful)} successful responses`}
              icon={ArrowUpRight}
              tone="green"
            />
            <Metric
              label="Client errors"
              value={formatCount(summary.clientErrors)}
              hint="HTTP 4xx responses"
              icon={ArrowDownRight}
              tone="amber"
            />
            <Metric
              label="Server errors"
              value={formatCount(summary.serverErrors)}
              hint="HTTP 5xx responses"
              icon={ShieldAlert}
              tone="rose"
            />
            <Metric
              label="Rate limited"
              value={formatCount(summary.rateLimited)}
              hint="Requests rejected by policy"
              icon={ShieldAlert}
              tone="amber"
            />
            <Metric
              label="Idempotency replays"
              value={formatCount(summary.idempotencyReplays)}
              hint="Previously completed requests replayed"
              icon={Zap}
              tone="violet"
            />
            <Metric
              label="Average duration"
              value={formatDuration(summary.avgDurationMs)}
              hint="Across recorded requests"
              icon={Timer}
              tone="blue"
            />
            <Metric
              label="Maximum duration"
              value={formatDuration(summary.maxDurationMs)}
              hint="Slowest recorded request"
              icon={Clock3}
              tone="rose"
            />
          </div>

          <div className="analytics-content-grid">
            <section className="panel-card analytics-panel">
              <div className="analytics-panel-heading">
                <div>
                  <span className="eyebrow">REQUEST CLASSIFICATION</span>
                  <h2>Outcome distribution</h2>
                  <p>
                    Counts grouped by the outcome recorded by Smart Gateway.
                  </p>
                </div>
                <span className="analytics-panel-icon">
                  <Activity size={18} />
                </span>
              </div>
              <OutcomeBreakdown outcomes={outcomes} />
            </section>
            <section className="panel-card analytics-panel analytics-insight-panel">
              <span className="eyebrow">PERFORMANCE SNAPSHOT</span>
              <h2>Gateway response profile</h2>
              <div className="insight-value">
                {formatDuration(summary.avgDurationMs)}
              </div>
              <p>Average observed duration in this reporting window.</p>
              <div className="insight-divider" />
              <div className="insight-row">
                <span>Maximum duration</span>
                <strong>{formatDuration(summary.maxDurationMs)}</strong>
              </div>
              <div className="insight-row">
                <span>Requests recorded</span>
                <strong>{formatCount(summary.totalRequests)}</strong>
              </div>
              <div className="insight-row">
                <span>Replayed operations</span>
                <strong>{formatCount(summary.idempotencyReplays)}</strong>
              </div>
            </section>
          </div>

          <section className="panel-card analytics-panel">
            <div className="analytics-panel-heading">
              <div>
                <span className="eyebrow">ROUTE PERFORMANCE</span>
                <h2>Slowest routes</h2>
                <p>Routes ranked by average request duration.</p>
              </div>
            </div>
            {isPlatformAdmin && !organizationId ? (
              <div className="analytics-scope-note">
                <Filter size={17} />
                <div>
                  <strong>
                    Select an organization to inspect route performance.
                  </strong>
                  <p>
                    The backend requires one organization for the slowest-routes
                    aggregation. Global summary and outcome metrics remain
                    available.
                  </p>
                </div>
              </div>
            ) : routes.length ? (
              <div className="table-wrap">
                <table className="data-table analytics-table">
                  <thead>
                    <tr>
                      <th>Route</th>
                      <th>Requests</th>
                      <th>Average</th>
                      <th>Maximum</th>
                      <th>Server errors</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routes.map((route) => (
                      <tr key={route.routeId}>
                        <td>
                          <code className="code-chip">{route.routeId}</code>
                        </td>
                        <td>{formatCount(route.requests)}</td>
                        <td>
                          <strong>{formatDuration(route.avgDurationMs)}</strong>
                        </td>
                        <td>{formatDuration(route.maxDurationMs)}</td>
                        <td>{formatCount(route.serverErrors)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No route performance data"
                description="No route events were available for this organization and time range."
              />
            )}
          </section>
        </>
      ) : null}
    </>
  );
}
