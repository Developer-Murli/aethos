export default function LoadingState({ rows = 4 }) {
  return <div className="loading-list" aria-label="Loading">
    {Array.from({ length: rows }, (_, index) => <div className="loading-row" key={index}><span /><span /><span /></div>)}
  </div>;
}
