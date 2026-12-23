import { titleCase } from '../../utils/formatters';

export default function StatusBadge({ status, active }) {
  const value = status ?? (active ? 'ACTIVE' : 'INACTIVE');
  const normalized = String(value).toUpperCase();
  const variant = ['ACTIVE', 'SUCCESS', 'ENABLED'].includes(normalized)
    ? 'success'
    : ['PENDING', 'CREATED'].includes(normalized)
      ? 'warning'
      : ['SUSPENDED', 'DELETED', 'FAILED', 'INACTIVE', 'DISABLED'].includes(normalized)
        ? 'danger'
        : 'neutral';
  return <span className={`status-badge status-${variant}`}><span className="status-dot" />{titleCase(value)}</span>;
}
