import { AlertTriangle, RefreshCw } from 'lucide-react';
import Button from './Button';

export default function ErrorState({ title = 'Unable to load this data', description = 'The API request could not be completed. Check the service and try again.', onRetry }) {
  return <div className="error-state">
    <div className="error-icon"><AlertTriangle size={21} /></div>
    <h3>{title}</h3>
    <p>{description}</p>
    {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}><RefreshCw size={14} />Try again</Button>}
  </div>;
}
