import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function FilterChip({
  active = false,
  children,
  className = '',
  ...rest
}: {
  active?: boolean;
  children: ReactNode;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`filter-chip ${active ? 'active' : ''} ${className}`.trim()}
      aria-pressed={active}
      {...rest}
    >
      {children}
    </button>
  );
}
