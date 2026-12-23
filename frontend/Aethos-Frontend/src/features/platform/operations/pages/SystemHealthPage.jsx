import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Clock3,
  Database,
  Network,
  RefreshCw,
  Server,
} from "lucide-react";
import PageHeader from "../../../../components/ui/PageHeader";
import Button from "../../../../components/ui/Button";
import { healthService } from "../../../../services/health/healthService";

function statusOf(result, kind) {
  if (result?.status !== "fulfilled") return "UNREACHABLE";
  const data = result.value;
  if (kind === "management")
    return data?.serviceStatus === "UP"
      ? data?.dbStatus === "UP"
        ? "UP"
        : "DEGRADED"
      : "DOWN";
  return data?.appStatus === "UP" ? "UP" : "DOWN";
}

function HealthCard({ title, description, result, kind, port, lastChecked }) {
  const status = statusOf(result, kind);
  const data = result?.status === "fulfilled" ? result.value : null;
  const error = result?.status === "rejected";
  const isUp = status === "UP";
  return (
    <section
      className={`panel-card health-service-card health-${status.toLowerCase()}`}
    >
      <div className="health-card-top">
        <span className="health-service-icon">
          <Server size={19} />
        </span>
        <span
          className={`health-state-pill ${isUp ? "is-up" : status === "DEGRADED" ? "is-degraded" : "is-down"}`}
        >
          <i />
          {status}
        </span>
      </div>
      <h2>{title}</h2>
      <p>{data?.serviceDescription || description}</p>
      <div className="health-card-details">
        <div>
          <span>Port</span>
          <strong>{port}</strong>
        </div>
        <div>
          <span>Last checked</span>
          <strong>
            {lastChecked ? new Date(lastChecked).toLocaleTimeString() : "—"}
          </strong>
        </div>
      </div>
      {kind === "management" && (
        <div className="health-dependency">
          <Database size={15} />
          <span>MySQL</span>
          <strong
            className={data?.dbStatus === "UP" ? "text-good" : "text-bad"}
          >
            {data?.dbStatus || (error ? "Unavailable" : "—")}
          </strong>
        </div>
      )}
      {error && (
        <div className="health-error-note">
          <AlertTriangle size={14} />
          {result.reason?.message ||
            "Service did not respond to the health check."}
        </div>
      )}
    </section>
  );
}

export default function SystemHealthPage() {
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    const result = await healthService.all();
    setSnapshot(result);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => load(true), 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  const services = snapshot
    ? [snapshot.management, snapshot.gateway, snapshot.analytics]
    : [];
  const serviceStatuses = services.map((item, index) =>
    statusOf(item, ["management", "gateway", "analytics"][index]),
  );
  const upCount = serviceStatuses.filter((status) => status === "UP").length;
  const respondingCount = serviceStatuses.filter(
    (status) => status === "UP" || status === "DEGRADED",
  ).length;
  const hasDegradedService = serviceStatuses.includes("DEGRADED");
  const overall = !snapshot
    ? "CHECKING"
    : upCount === 3
      ? "ALL OPERATIONAL"
      : respondingCount === 3 && hasDegradedService
        ? "DEGRADED"
        : `${respondingCount} OF 3 RESPONDING`;

  return (
    <>
      <PageHeader
        eyebrow="PLATFORM / OPERATIONS"
        title="System health"
        description="Application-level availability across the three Aethos services."
        actions={
          <Button
            variant="secondary"
            loading={refreshing}
            onClick={() => load(true)}
          >
            <RefreshCw size={15} />
            Refresh checks
          </Button>
        }
      />
      <section className="health-overview-banner">
        <div className="health-overview-icon">
          <Activity size={24} />
        </div>
        <div>
          <span className="eyebrow">PLATFORM AVAILABILITY</span>
          <h2>{overall}</h2>
          <p>
            {snapshot
              ? `Last checked ${new Date(snapshot.checkedAt).toLocaleString()}. Checks repeat every 30 seconds while this page is open.`
              : "Checking service endpoints…"}
          </p>
        </div>
        <div className="health-overview-count">
          <strong>{snapshot ? `${respondingCount}/3` : "—"}</strong>
          <span>services responding</span>
        </div>
      </section>
      {loading && !snapshot ? (
        <div className="panel-card">
          <div className="loading-state">Checking service health…</div>
        </div>
      ) : (
        <div className="health-services-grid">
          <HealthCard
            title="API Management Service"
            description="Control plane for organizations, users and route configuration."
            result={snapshot?.management}
            kind="management"
            port="8082"
            lastChecked={snapshot?.checkedAt}
          />
          <HealthCard
            title="Smart Gateway Service"
            description="Data plane for incoming API traffic and request forwarding."
            result={snapshot?.gateway}
            kind="gateway"
            port="8081"
            lastChecked={snapshot?.checkedAt}
          />
          <HealthCard
            title="Analytics Service"
            description="Processes Gateway access events and serves aggregated statistics."
            result={snapshot?.analytics}
            kind="analytics"
            port="8083"
            lastChecked={snapshot?.checkedAt}
          />
        </div>
      )}
      <section className="panel-card health-architecture-panel">
        <div className="analytics-panel-heading">
          <div>
            <span className="eyebrow">SERVICE TOPOLOGY</span>
            <h2>How Aethos is connected</h2>
            <p>
              Logical service responsibilities, not a live dependency graph.
            </p>
          </div>
          <Network size={19} />
        </div>
        <div className="health-topology">
          <div className="topology-node">
            <strong>React Frontend</strong>
            <small>Administrator workspace</small>
          </div>
          <span className="topology-line" />
          <div className="topology-services">
            <div>
              <strong>Management</strong>
              <small>Organizations · Routes</small>
            </div>
            <div>
              <strong>Smart Gateway</strong>
              <small>Routing · Policies</small>
            </div>
            <div>
              <strong>Analytics</strong>
              <small>Events · Aggregations</small>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
