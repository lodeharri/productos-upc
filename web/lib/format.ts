export function formatUtc(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

export function formatUtcShort(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const iso = date.toISOString();
  // La columna de la tabla ya indica UTC; se omite para no ensanchar.
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
}

export function isoToUtcInput(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  // datetime-local se llena con los componentes UTC, no con los locales.
  return date.toISOString().slice(0, 16);
}

export function utcInputToIso(value: string): string {
  if (!value) return new Date().toISOString();
  const withSeconds = value.length === 16 ? `${value}:00` : value;
  const date = new Date(`${withSeconds}Z`);
  return Number.isNaN(date.getTime())
    ? new Date().toISOString()
    : date.toISOString();
}
