import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock3,
  Plus,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import PageHeader from '../../../components/ui/PageHeader';
import StatCard from '../../../components/ui/StatCard';
import StatusBadge from '../../../components/ui/StatusBadge';
import Button from '../../../components/ui/Button';
import LoadingState from '../../../components/ui/LoadingState';
import EmptyState from '../../../components/ui/EmptyState';
import ErrorState from '../../../components/ui/ErrorState';
import { organizationService } from '../organizations/services/organizationService';
import { analyticsService } from '../../analytics/services/analyticsService';
import { formatDate } from '../../../utils/formatDate';
import { getApiError } from '../../../services/api/apiError';

export default function PlatformDashboard() {
  const [organizations, setOrganizations] = useState([]);
  const [trafficSummary, setTrafficSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    const [organizationResult, analyticsResult] = await Promise.allSettled([
      organizationService.list(),
      analyticsService.summary(),
    ]);

    if (organizationResult.status === 'fulfilled') {
      setOrganizations(Array.isArray(organizationResult.value) ? organizationResult.value : []);
      setLoadError('');
    } else {
      const message = getApiError(organizationResult.reason);
      setLoadError(message);
      toast.error(message);
    }

    if (analyticsResult.status === 'fulfilled') {
      setTrafficSummary(analyticsResult.value);
    } else {
      setTrafficSummary(null);
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => ({
    total: organizations.length,
    active: organizations.filter((item) => item.status === 'ACTIVE').length,
    pending: organizations.filter((item) => item.status === 'PENDING').length,
    suspended: organizations.filter((item) => item.status === 'SUSPENDED').length,
  }), [organizations]);

  const recent = useMemo(() => [...organizations]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5), [organizations]);

  return (
    <>
      <PageHeader
        eyebrow="PLATFORM ADMIN / OVERVIEW"
        title="Good morning, administrator"
        description="A live snapshot of the organizations connected to your control plane."
        actions={(
          <Button variant="secondary" loading={refreshing} onClick={() => load(true)}>
            <RefreshCw size={15} />
            Refresh
          </Button>
        )}
      />

      <div className="welcome-banner">
        <div className="welcome-banner-copy">
          <span className="banner-kicker">PLATFORM HEALTH</span>
          <h2>Your control plane is ready.</h2>
          <p>Review tenant activity and keep your organization workspace in good shape.</p>
          <Link to="/platform/organizations" className="banner-link">
            Manage organizations <ArrowRight size={15} />
          </Link>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="banner-ring ring-one" />
          <div className="banner-ring ring-two" />
          <div className="banner-lock"><ShieldAlert size={34} /></div>
          <span className="banner-spark spark-one" />
          <span className="banner-spark spark-two" />
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Total organizations" value={loading ? '—' : counts.total} detail="Across this platform" icon={Building2} tone="blue" />
        <StatCard label="Active organizations" value={loading ? '—' : counts.active} detail="Eligible to use the gateway" icon={CheckCircle2} tone="green" />
        <StatCard label="Awaiting activation" value={loading ? '—' : counts.pending} detail="Pending platform review" icon={Clock3} tone="amber" />
        <StatCard label="Suspended" value={loading ? '—' : counts.suspended} detail="Currently restricted" icon={ShieldAlert} tone="rose" />
      </div>

      <section className="panel-card analytics-dashboard-strip">
        <div className="analytics-dashboard-strip-heading">
          <div>
            <span className="eyebrow">GATEWAY TRAFFIC · LAST 24 HOURS</span>
            <h2>Platform traffic snapshot</h2>
            <p>Aggregated request telemetry across all organizations.</p>
          </div>
          <Link to="/platform/analytics" className="btn btn-secondary">
            Open analytics <ArrowRight size={14} />
          </Link>
        </div>
        <div className="analytics-strip-metrics">
          <div><span>Total requests</span><strong>{trafficSummary ? Number(trafficSummary.totalRequests || 0).toLocaleString() : '—'}</strong></div>
          <div><span>Successful</span><strong>{trafficSummary ? Number(trafficSummary.successful || 0).toLocaleString() : '—'}</strong></div>
          <div><span>Rate limited</span><strong>{trafficSummary ? Number(trafficSummary.rateLimited || 0).toLocaleString() : '—'}</strong></div>
          <div><span>Average duration</span><strong>{trafficSummary ? `${Number(trafficSummary.avgDurationMs || 0).toLocaleString()} ms` : '—'}</strong></div>
        </div>
        {!trafficSummary && <p className="analytics-muted-note">Analytics summary is currently unavailable. Organization management remains available.</p>}
      </section>

      <div className="dashboard-quick-links">
        <Link to="/platform/analytics">
          <TrendingUp size={16} />
          <span><strong>Platform analytics</strong><small>Explore outcomes and organization traffic</small></span>
          <ArrowRight size={15} />
        </Link>
        <Link to="/platform/system-health">
          <ShieldAlert size={16} />
          <span><strong>System health</strong><small>Check Management, Gateway and Analytics</small></span>
          <ArrowRight size={15} />
        </Link>
      </div>

      <section className="panel-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">LATEST ACTIVITY</span>
            <h2>Recently added organizations</h2>
            <p>Newest tenants registered with Aethos.</p>
          </div>
          <Link className="text-link" to="/platform/organizations">
            View all <ArrowRight size={15} />
          </Link>
        </div>
        <div className="panel-card">
          {loading ? <LoadingState /> : loadError ? <ErrorState description={loadError} onRetry={() => load()} /> : recent.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Organization</th><th>Slug</th><th>Status</th><th>Created</th><th /></tr></thead>
                <tbody>
                  {recent.map((org) => (
                    <tr key={org.id}>
                      <td>
                        <div className="org-cell">
                          <span className="org-avatar">{org.name?.[0]?.toUpperCase() || 'O'}</span>
                          <div><strong>{org.name}</strong><small>Organization #{org.id}</small></div>
                        </div>
                      </td>
                      <td><code className="code-chip">{org.slug}</code></td>
                      <td><StatusBadge status={org.status} /></td>
                      <td className="muted-cell">{formatDate(org.createdAt, { time: false })}</td>
                      <td><Link to={`/platform/organizations/${org.id}`} className="row-action">Details <ArrowRight size={14} /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No organizations yet"
              description="Create your first organization to start onboarding tenants."
              action={<Link className="btn btn-primary" to="/platform/organizations"><Plus size={15} />Create organization</Link>}
            />
          )}
        </div>
      </section>

      <div className="footnote">
        <TrendingUp size={14} /> Organization counts are derived from the Management Service; traffic values are aggregated by Analytics.
      </div>
    </>
  );
}
