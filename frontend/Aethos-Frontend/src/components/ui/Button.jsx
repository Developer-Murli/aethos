import { LoaderCircle } from 'lucide-react';

const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
  subtle: 'btn-subtle',
};

export default function Button({ children, variant = 'primary', size = 'md', loading = false, disabled, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`btn inline-flex items-center justify-center gap-2 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${variants[variant] || variants.primary} btn-${size} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <LoaderCircle size={15} className="animate-spin" />}
      {children}
    </button>
  );
}
