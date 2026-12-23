import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowRight, ArrowUpRight, Clock3, Network, ShieldCheck, TerminalSquare, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import PageHeader from '../../../components/ui/PageHeader';
import StatCard from '../../../components/ui/StatCard';
import StatusBadge from '../../../components/ui/StatusBadge';
import LoadingState from '../../../components/ui/LoadingState';
import EmptyState from '../../../components/ui/EmptyState';
import ErrorState from '../../../components/ui/ErrorState';
import { useAuth } from '../../../hooks/useAuth';
import { tenantOrganizationService } from '../organization/services/tenantOrganizationService';
import { routeService } from '../routes/services/routeService';
import { analyticsService } from '../../analytics/services/analyticsService';
import { formatDate } from '../../../utils/formatDate';
import { getApiError } from '../../../services/api/apiError';

export default function TenantDashboard() {
  const { organizationId } = useAuth();
  const [organization, setOrganization] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [audit, setAudit] = useState([]);
  const [trafficSummary, setTrafficSummary] = useState(null);
  const [slowRoutes, setSlowRoutes] = useState([]);
  const [routesError, setRoutesError] = useState('');
  const [auditError, setAuditError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    const results = await Promise.allSettled([
      tenantOrganizationService.getOwn(),
      routeService.list(),
      routeService.auditRecords(),
      analyticsService.summary(),
      analyticsService.routes({ limit: 5 }),
    ]);

    if (results[0].status === 'fulfilled') setOrganization(results[0].value);
    else toast.error(getApiError(results[0].reason, 'Unable to load organization information.'));

    if (results[1].status === 'fulfilled') {
      setRoutes(Array.isArray(results[1].value) ? results[1].value : []);
      setRoutesError('');
    } else {
      const message = getApiError(results[1].reason);
      setRoutesError(message);
      toast.error(message);
    }

    if (results[2].status === 'fulfilled') {
      setAudit(Array.isArray(results[2].value) ? results[2].value : []);
      setAuditError('');
    } else {
      setAudit([]);
      setAuditError(getApiError(results[2].reason));
    }

    setTrafficSummary(results[3].status === 'fulfilled' ? results[3].value : null);
    setSlowRoutes(results[4].status === 'fulfilled' && Array.isArray(results[4].value) ? results[4].value : []);

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeCount = routes.filter((route) => route.active).length;
  const recentAudit = audit.slice(0, 4);

  return (
    <>
      <PageHeader
        eyebrow="TENANT ADMIN / OVERVIEW"
        title={`Welcome${organization?.name ? `, ${organization.name}` : ''}`}
        description="Your organization’s API routes, policy posture and recent control-plane activity."
        actions={(
          <>
            <ButtonLink to="/tenant/playground" variant="secondary"><TerminalSquare size={15} />API Playground</ButtonLink>
            <ButtonLink to="/tenant/routes" variant="primary"><Network size={15} />Manage routes</ButtonLink>
          </>
        )}
      />

      <div className="tenant-hero">
        <div>
          <span className="banner-kicker">TENANT WORKSPACE <span className="tenant-org-id">· ORG {organization?.id ?? organizationId ?? '—'}</span></span>
          <h2>{organization?.name || 'Your organization workspace'}</h2>
          <p>Manage the routes and rules that connect your clients to backend services.</p>
          <div className="tenant-hero-meta">
            <span><span className="pulse-dot" /> API management online</span>
            <span className="hero-meta-divider" />
            <span>Namespace <code>/{organization?.slug || 'your-org'}/</code></span>
          </div>
        </div>
        <div className="tenant-hero-icon" aria-hidden="true"><div className="hero-grid-lines" /><ShieldCheck size={38} /></div>
      </div>

      <div className="stats-grid stats-grid-3">
        <StatCard label="Total API routes" value={loading ? '—' : routes.length} detail="Configured for this tenant" icon={Network} tone="blue" />
        <StatCard label="Active routes" value={loading ? '—' : activeCount} detail="Available to the gateway" icon={Zap} tone="green" />
        <StatCard label="Audit events" value={loading ? '—' : audit.length} detail="Recorded control-plane actions" icon={Activity} tone="violet" />
      </div>

      <section className="panel-card analytics-dashboard-strip">
        <div className="analytics-dashboard-strip-heading">
          <div>
            <span className="eyebrow">GATEWAY TRAFFIC · LAST 24 HOURS</span>
            <h2>Traffic at a glance</h2>
            <p>Operational statistics reported for your organization.</p>
          </div>
          <div className="dashboard-strip-actions">
            <button type="button" className="text-link" onClick={() => load(true)} disabled={refreshing}>
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
            <Link to="/tenant/analytics" className="btn btn-secondary">View analytics <ArrowRight size={14} /></Link>
          </div>
        </div>
        <div className="analytics-strip-metrics">
          <div><span>Total requests</span><strong>{trafficSummary ? Number(trafficSummary.totalRequests || 0).toLocaleString() : '—'}</strong></div>
          <div><span>Successful</span><strong>{trafficSummary ? Number(trafficSummary.successful || 0).toLocaleString() : '—'}</strong></div>
          <div><span>Rate limited</span><strong>{trafficSummary ? Number(trafficSummary.rateLimited || 0).toLocaleString() : '—'}</strong></div>
          <div><span>Average duration</span><strong>{trafficSummary ? `${Number(trafficSummary.avgDurationMs || 0).toLocaleString()} ms` : '—'}</strong></div>
        </div>
        {!trafficSummary && <p className="analytics-muted-note">Traffic statistics are not available for this reporting window.</p>}
      </section>

      <div className="dashboard-columns">
        <section className="panel-section">
          <div className="section-heading">
            <div><span className="eyebrow">ROUTE CATALOG</span><h2>Your API routes</h2><p>Current route configuration and activation state.</p></div>
            <Link to="/tenant/routes" className="text-link">View all <ArrowRight size={15} /></Link>
          </div>
          <div className="panel-card">
            {loading ? <LoadingState rows={4} /> : routesError ? <ErrorState description={routesError} onRetry={() => load()} /> : routes.length ? (
              <div className="compact-list">
                {routes.slice(0, 5).map((route) => (
                  <div className="compact-list-item" key={route.id}>
                    <div className="route-symbol"><Network size={16} /></div>
                    <div className="compact-main"><strong>{route.name}</strong><code>{route.pathPattern}</code></div>
                    <StatusBadge active={route.active} />
                    <span className="version-chip">v{route.configurationVersion}</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No routes configured" description="Add your first API route to connect a public path to your backend service." action={<Link className="btn btn-primary" to="/tenant/routes">Create your first route</Link>} />
            )}
          </div>
        </section>

        <section className="panel-section">
          <div className="section-heading">
            <div><span className="eyebrow">CONTROL PLANE</span><h2>Recent activity</h2><p>Latest changes in your organization.</p></div>
            <Link to="/tenant/audit" className="text-link">Audit log <ArrowRight size={15} /></Link>
          </div>
          <div className="panel-card activity-card">
            {loading ? <LoadingState rows={4} /> : auditError ? <ErrorState description={auditError} onRetry={() => load()} /> : recentAudit.length ? (
              <div className="activity-list">
                {recentAudit.map((record) => (
                  <div className="activity-item" key={record.id}>
                    <div className={`activity-marker ${record.result === 'SUCCESS' ? 'activity-success' : 'activity-neutral'}`}><Activity size={14} /></div>
                    <div className="activity-copy"><strong>{record.action?.replace(/_/g, ' ') || 'Activity'}</strong><p>{record.details || `${record.resourceType} · ${record.resourceId}`}</p><small>{record.actor} · {formatDate(record.createdAt)}</small></div>
                    <span className="activity-arrow"><ArrowUpRight size={14} /></span>
                  </div>
                ))}
              </div>
            ) : <EmptyState title="No activity recorded" description="Your organization's management actions will appear here." />}
          </div>
        </section>
      </div>

      <section className="panel-section">
        <div className="section-heading">
          <div><span className="eyebrow">ROUTE TELEMETRY</span><h2>Slowest routes</h2><p>Ranked by average request duration in the last 24 hours.</p></div>
          <Link to="/tenant/analytics" className="text-link">Full analytics <ArrowRight size={14} /></Link>
        </div>
        <div className="panel-card">
          {slowRoutes.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Route</th><th>Requests</th><th>Average</th><th>Maximum</th><th>5xx errors</th></tr></thead>
                <tbody>
                  {slowRoutes.slice(0, 5).map((route) => (
                    <tr key={route.routeId}>
                      <td><code className="code-chip">{route.routeId}</code></td>
                      <td>{Number(route.requests || 0).toLocaleString()}</td>
                      <td>{Number(route.avgDurationMs || 0).toLocaleString()} ms</td>
                      <td>{Number(route.maxDurationMs || 0).toLocaleString()} ms</td>
                      <td>{Number(route.serverErrors || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="analytics-empty-inline">No route performance records are available for the current reporting window.</div>}
        </div>
      </section>

      {organization && <div className="footnote"><Clock3 size={14} /> Organization settings were last updated {formatDate(organization.updatedAt)}.</div>}
    </>
  );
}

function ButtonLink({ to, variant, children }) {
  return <Link to={to} className={`btn btn-${variant}`}>{children}</Link>;
}
