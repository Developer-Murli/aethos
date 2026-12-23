export default function PageHeader({ eyebrow, title, description, actions }) {
  return <div className="page-header flex items-end justify-between gap-5">
    <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {actions && <div className="page-actions">{actions}</div>}
  </div>;
}
