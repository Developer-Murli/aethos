import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Clock3, FileClock, GitCommitHorizontal } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import PageHeader from '../../../../components/ui/PageHeader';
import StatusBadge from '../../../../components/ui/StatusBadge';
import LoadingState from '../../../../components/ui/LoadingState';
import EmptyState from '../../../../components/ui/EmptyState';
import ErrorState from '../../../../components/ui/ErrorState';
import { routeService } from '../../routes/services/routeService';
import { formatDate } from '../../../../utils/formatDate';
import { titleCase, safeJsonParse } from '../../../../utils/formatters';
import { getApiError } from '../../../../services/api/apiError';

export default function RouteVersionsPage() {
  const { routeId } = useParams();
  const decodedRouteId = decodeURIComponent(routeId || '');
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [loadError, setLoadError] = useState('');

  async function retryLoad() {
    setLoading(true);
    try { setVersions(await routeService.versions(decodedRouteId)); setLoadError(''); }
    catch (error) { const message = getApiError(error); setLoadError(message); toast.error(message); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    let mounted = true;
    routeService.versions(decodedRouteId).then((data) => { if (mounted) { setVersions(data); setLoadError(''); } })
      .catch((error) => { if (mounted) { const message = getApiError(error); setLoadError(message); toast.error(message); } })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [decodedRouteId]);

  return <>
    <div className="back-row"><Link to="/tenant/routes" className="back-link"><ArrowLeft size={15} />Back to API routes</Link></div>
    <PageHeader eyebrow="TENANT ADMIN / CONFIGURATION HISTORY" title={`Route history · ${decodedRouteId}`} description="Every create, update, activation and deletion is stored as a versioned configuration snapshot." />
    <div className="history-summary"><div className="history-summary-icon"><FileClock size={20} /></div><div><strong>{versions.length} configuration versions</strong><span>Newest version appears first. Snapshot content is read-only.</span></div></div>
    <section className="panel-card history-panel">
      {loading ? <LoadingState rows={4} /> : loadError ? <ErrorState description={loadError} onRetry={retryLoad} /> : versions.length ? <div className="timeline">{versions.map((version, index) => {
        const isOpen = expanded === version.id;
        const snapshot = safeJsonParse(version.configurationSnapshot);
        let pretty = typeof snapshot === 'string' ? snapshot : JSON.stringify(snapshot, null, 2);
        return <article className="timeline-item" key={version.id}><div className="timeline-rail"><span className={`timeline-dot ${index === 0 ? 'timeline-dot-current' : ''}`}><GitCommitHorizontal size={13} /></span>{index < versions.length - 1 && <span className="timeline-line" />}</div><div className="timeline-content"><button className="timeline-header" onClick={() => setExpanded(isOpen ? null : version.id)}><div className="timeline-title"><span className="version-chip">v{version.versionNumber}</span><strong>{titleCase(version.changeType)}</strong><StatusBadge status={version.changeType} /></div><div className="timeline-meta"><span><Clock3 size={13} />{formatDate(version.createdAt)}</span><span>{isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</span></div></button>{isOpen && <div className="snapshot-panel"><div className="snapshot-label">CONFIGURATION SNAPSHOT</div><pre>{pretty || 'No snapshot available.'}</pre></div>}</div></article>;
      })}</div> : <EmptyState title="No versions found" description="Configuration versions will appear after this route is created or changed." />}
    </section>
  </>;
}
