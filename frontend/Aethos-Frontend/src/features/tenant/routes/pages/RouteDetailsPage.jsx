import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Clock3, Edit3, FileClock, Globe, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '../../../../components/ui/PageHeader';
import StatusBadge from '../../../../components/ui/StatusBadge';
import LoadingState from '../../../../components/ui/LoadingState';
import ErrorState from '../../../../components/ui/ErrorState';
import { routeService } from '../services/routeService';
import { formatDate } from '../../../../utils/formatDate';
import { getApiError } from '../../../../services/api/apiError';

export default function RouteDetailsPage() {
  const { routeDbId } = useParams();
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try { setRoute(await routeService.get(routeDbId)); setError(''); }
    catch (requestError) { setError(getApiError(requestError, 'Unable to load this route.')); }
    finally { setLoading(false); }
  }, [routeDbId]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <><PageHeader eyebrow="TENANT / API ROUTES" title="Route details" /><div className="panel-card"><LoadingState rows={6} /></div></>;
  if (error || !route) return <><ErrorState description={error || 'Route not found.'} onRetry={load} /><Link to="/tenant/routes" className="text-link"><ArrowLeft size={15} />Back to routes</Link></>;

  return <>
    <div className="back-row"><Link to="/tenant/routes" className="back-link"><ArrowLeft size={15} />All API routes</Link></div>
    <PageHeader eyebrow={`TENANT / ROUTE / ${route.routeId}`} title={route.name} description={route.pathPattern} actions={<><Link className="btn btn-secondary" to={`/tenant/routes/${encodeURIComponent(route.routeId)}/versions`}><FileClock size={15} />Version history</Link><Link className="btn btn-primary" to="/tenant/routes"><Edit3 size={15} />Open route manager</Link></>} />
    <div className="route-detail-summary-grid">
      <section className="panel-card route-detail-hero"><div className="route-detail-hero-top"><span className="route-detail-symbol"><Globe size={20} /></span><StatusBadge active={route.active} /></div><span className="eyebrow">ROUTE ID</span><h2>{route.routeId}</h2><code>{route.pathPattern}</code><div className="route-detail-target"><span>Target destination</span><strong>{route.targetBaseUrl}{route.targetPathPrefix}</strong></div></section>
      <section className="panel-card route-detail-metrics"><div><span>Configuration version</span><strong>v{route.configurationVersion ?? '—'}</strong></div><div><span>Requests per minute</span><strong>{route.requestsPerMinute ?? 'Unlimited / not configured'}</strong></div><div><span>Response timeout</span><strong>{route.responseTimeoutMs} ms</strong></div><div><span>Idempotency</span><strong>{route.idempotencyEnabled ? 'Enabled' : 'Disabled'}</strong></div></section>
    </div>
    <div className="route-detail-content-grid">
      <section className="panel-card analytics-panel"><div className="analytics-panel-heading"><div><span className="eyebrow">REQUEST POLICY</span><h2>Allowed HTTP methods</h2><p>Methods permitted for requests matching this route.</p></div><ShieldCheck size={19} /></div><div className="method-chips route-detail-methods">{(route.allowedMethods || []).map((method) => <span key={method}>{method}</span>)}</div></section>
      <section className="panel-card analytics-panel"><div className="analytics-panel-heading"><div><span className="eyebrow">CONFIGURATION LIFECYCLE</span><h2>Route metadata</h2></div><Clock3 size={19} /></div><div className="detail-list"><div><span>Created</span><strong>{formatDate(route.createdAt)}</strong></div><div><span>Last updated</span><strong>{formatDate(route.updatedAt)}</strong></div><div><span>Database ID</span><strong>#{route.id}</strong></div></div></section>
    </div>
    <section className="panel-card analytics-panel"><div className="analytics-panel-heading"><div><span className="eyebrow">HEADER TRANSFORMATIONS</span><h2>Header rules</h2><p>Rules applied to request or response headers by the Gateway.</p></div></div>{route.headerRules?.length ? <div className="route-header-rules">{route.headerRules.map((rule, index) => <div className="route-header-rule" key={`${rule.headerName}-${index}`}><span className="route-rule-direction">{rule.direction}</span><strong>{rule.action}</strong><code>{rule.headerName}</code><span>{rule.action === 'ADD' ? rule.headerValue : 'Value removed'}</span></div>)}</div> : <p className="muted-cell">No header transformations are configured for this route.</p>}</section>
  </>;
}
