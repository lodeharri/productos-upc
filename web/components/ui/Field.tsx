import type { ReactNode } from 'react';

export function Field({
  label,
  htmlFor,
  error,
  className = '',
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`field ${className}`.trim()} htmlFor={htmlFor}>
      <span>{label}</span>
      {children}
      {error ? <small className="field-error">{error}</small> : null}
    </label>
  );
}
