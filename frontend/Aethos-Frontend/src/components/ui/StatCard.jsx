import { ArrowUpRight } from 'lucide-react';

export default function StatCard({ label, value, detail, icon: Icon, tone = 'blue' }) {
  return <div className="stat-card">
    <div className="stat-top"><span>{label}</span><span className={`stat-icon stat-${tone}`}>{Icon && <Icon size={17} />}</span></div>
    <div className="stat-value">{value ?? '—'}</div>
    <div className="stat-foot"><span>{detail}</span><ArrowUpRight size={14} /></div>
  </div>;
}
