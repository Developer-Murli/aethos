import { useEffect, useMemo, useState } from 'react';
import { Activity, CheckCircle2, Clock3, Filter, Search, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '../../../../components/ui/PageHeader';
import StatusBadge from '../../../../components/ui/StatusBadge';
import LoadingState from '../../../../components/ui/LoadingState';
import EmptyState from '../../../../components/ui/EmptyState';
import ErrorState from '../../../../components/ui/ErrorState';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import { routeService } from '../../routes/services/routeService';
import { formatDate } from '../../../../utils/formatDate';
import { getApiError } from '../../../../services/api/apiError';

export default function AuditPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [resultFilter, setResultFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);

  async function load() {
    setLoading(true);
    try { setRecords(await routeService.auditRecords()); setLoadError(''); }
    catch (error) { const message = getApiError(error); setLoadError(message); toast.error(message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => records.filter((record) => {
    const haystack = [record.actor, record.action, record.resourceType, record.resourceId, record.details, record.correlationId].join(' ').toLowerCase();
    return (!query || haystack.includes(query.toLowerCase())) && (resultFilter === 'ALL' || record.result === resultFilter);
  }), [records, query, resultFilter]);

  return <>
    <PageHeader eyebrow="TENANT ADMIN / OBSERVABILITY" title="Audit log" description="A chronological record of management actions performed inside your organization." actions={<button className="btn btn-secondary" onClick={load}><Activity size={15} />Refresh log</button>} />
    <div className="audit-metrics"><div><span className="audit-metric-icon"><Activity size={17} /></span><strong>{records.length}</strong><small>Total events</small></div><div><span className="audit-metric-icon audit-green"><CheckCircle2 size={17} /></span><strong>{records.filter((record) => record.result === 'SUCCESS').length}</strong><small>Successful</small></div><div><span className="audit-metric-icon audit-amber"><Clock3 size={17} /></span><strong>{records.length ? Math.round(records.reduce((sum, record) => sum + (Number(record.durationMs) || 0), 0) / records.length) : 0} ms</strong><small>Average recorded duration</small></div></div>
    <section className="panel-card list-panel">
      <div className="table-toolbar"><div className="table-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search actor, action, resource or details…" /></div><div className="toolbar-filters"><Filter size={15} /><select value={resultFilter} onChange={(event) => setResultFilter(event.target.value)}><option value="ALL">All results</option><option value="SUCCESS">Success</option><option value="FAILED">Failed</option></select></div></div>
      {loading ? <LoadingState rows={5} /> : loadError ? <ErrorState description={loadError} onRetry={load} /> : filtered.length ? <div className="table-wrap"><table className="data-table audit-table"><thead><tr><th>Action</th><th>Actor</th><th>Resource</th><th>Result</th><th>Duration</th><th>Timestamp</th><th /></tr></thead><tbody>{filtered.map((record) => <tr key={record.id}><td><div className="audit-action"><span className="audit-row-icon">{record.result === 'SUCCESS' ? <CheckCircle2 size={15} /> : <XCircle size={15} />}</span><div><strong>{record.action?.replace(/_/g, ' ')}</strong><small>{record.details || 'No additional details'}</small></div></div></td><td><span className="actor-chip">{record.actor}</span></td><td><div className="resource-cell"><strong>{record.resourceType}</strong><code>{record.resourceId}</code></div></td><td><StatusBadge status={record.result} /></td><td className="muted-cell">{record.durationMs ?? '—'} ms</td><td className="muted-cell">{formatDate(record.createdAt)}</td><td><button className="text-link" onClick={() => setSelected(record)}>Details</button></td></tr>)}</tbody></table></div> : <EmptyState title="No audit events found" description={records.length ? 'Try a different search or result filter.' : 'Actions such as route creation and updates will appear here.'} />}
      <div className="table-footer"><span>Showing {filtered.length} of {records.length} events</span><span>Newest events are shown first by the API</span></div>
    </section>
    <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Audit event details" description={`Event #${selected?.id ?? ''}`}>
      {selected && <div className="audit-detail-grid"><div><span>Action</span><strong>{selected.action}</strong></div><div><span>Actor</span><strong>{selected.actor}</strong></div><div><span>Resource type</span><strong>{selected.resourceType}</strong></div><div><span>Resource ID</span><strong>{selected.resourceId}</strong></div><div><span>Result</span><StatusBadge status={selected.result} /></div><div><span>Duration</span><strong>{selected.durationMs} ms</strong></div><div><span>Created at</span><strong>{formatDate(selected.createdAt)}</strong></div><div><span>Correlation ID</span><code>{selected.correlationId || 'Not supplied'}</code></div><div className="audit-detail-wide"><span>Details</span><p>{selected.details || 'No details supplied.'}</p></div></div>}
      <div className="modal-actions"><Button variant="secondary" onClick={() => setSelected(null)}>Close</Button></div>
    </Modal>
  </>;
}
