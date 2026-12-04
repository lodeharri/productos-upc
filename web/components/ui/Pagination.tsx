import { Button } from './Button';

export function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const label = `${total} producto${total === 1 ? '' : 's'}`;

  if (totalPages <= 1) {
    return (
      <div className="pagination">
        <span className="muted small">{label}</span>
      </div>
    );
  }

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav className="pagination" aria-label="Paginación">
      <span className="muted small">
        {label} · página {page} de {totalPages}
      </span>

      <div className="pagination-controls">
        <Button
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          Anterior
        </Button>

        {pages.map((item) => (
          <button
            key={item}
            type="button"
            className={`page-button ${item === page ? 'active' : ''}`}
            onClick={() => onPageChange(item)}
            aria-current={item === page ? 'page' : undefined}
          >
            {item}
          </button>
        ))}

        <Button
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Siguiente
        </Button>
      </div>
    </nav>
  );
}
