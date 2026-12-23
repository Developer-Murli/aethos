export function FormField({ label, hint, error, children, className = '' }) {
  return <label className={`form-field flex flex-col gap-2 ${className}`}>
    <span className="form-label">{label}</span>
    {children}
    {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
  </label>;
}

export function TextInput({ className = '', ...props }) {
  return <input className={`form-input ${className}`} {...props} />;
}

export function SelectInput({ className = '', children, ...props }) {
  return <select className={`form-input form-select ${className}`} {...props}>{children}</select>;
}

export function TextArea({ className = '', ...props }) {
  return <textarea className={`form-input form-textarea ${className}`} {...props} />;
}
