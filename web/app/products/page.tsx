'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ApiError, deleteProduct, getProducts } from '../../lib/api';
import { formatUtc } from '../../lib/format';
import { useProtected } from '../../lib/session';
import type { Product } from '../../lib/types';
import { AppShell } from '../../components/AppShell';

export default function ProductsPage() {
  const { user, loading: sessionLoading } = useProtected();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProducts(await getProducts());
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'No se pudo cargar el catálogo',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!sessionLoading && user) {
      load();
    }
  }, [sessionLoading, user, load]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get('success');
    if (success === 'created') setMessage('Producto creado correctamente');
    if (success === 'updated') setMessage('Producto actualizado correctamente');
    if (success === 'deleted') setMessage('Producto eliminado correctamente');
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products;
    return products.filter((product) =>
      [
        product.upcDescription,
        product.upcCode,
        product.categoryCode,
        product.subCategoryCode,
      ]
        .join(' ')
        .toLowerCase()
        .includes(term),
    );
  }, [products, search]);

  async function handleDelete(product: Product) {
    if (
      !window.confirm(
        `¿Eliminar "${product.upcDescription}" (${product.upcCode})?`,
      )
    ) {
      return;
    }

    setMessage(null);
    try {
      await deleteProduct(product.id);
      setMessage('Producto eliminado correctamente');
      await load();
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'No se pudo eliminar',
      );
    }
  }

  const isAdmin = user?.role === 'admin';

  if (sessionLoading || !user) {
    return (
      <AppShell>
        <p className="muted">Cargando sesión…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="page-heading">
        <div>
          <span className="eyebrow">Catálogo</span>
          <h1>Productos</h1>
          <p className="muted">
            {products.length} productos activos. Los registros en revisión no se
            muestran por la API.
          </p>
        </div>

        <div className="heading-actions">
          {isAdmin ? (
            <Link className="button primary" href="/products/new">
              + Nuevo producto
            </Link>
          ) : null}
        </div>
      </section>

      {message ? <p className="alert success">{message}</p> : null}
      {error ? <p className="alert error">{error}</p> : null}

      <div className="toolbar">
        <input
          className="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por descripción, UPC, categoría…"
        />
        <span className="muted small">{filtered.length} resultados</span>
      </div>

      {loading ? (
        <p className="muted">Cargando productos…</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Descripción</th>
                <th>UPC</th>
                <th>Categoría</th>
                <th>Subcategoría</th>
                <th>Alta (UTC)</th>
                <th>Modificación (UTC)</th>
                <th className="right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((product) => (
                <tr key={product.id}>
                  <td className="strong">{product.upcDescription || '—'}</td>
                  <td>
                    <code>{product.upcCode}</code>
                  </td>
                  <td>{product.categoryCode}</td>
                  <td>{product.subCategoryCode}</td>
                  <td className="nowrap">{formatUtc(product.dateAdded)}</td>
                  <td className="nowrap">{formatUtc(product.updatedDate)}</td>
                  <td className="right nowrap">
                    <Link className="link" href={`/products/${product.id}`}>
                      Ver
                    </Link>
                    {isAdmin ? (
                      <>
                        {' · '}
                        <Link
                          className="link"
                          href={`/products/${product.id}/edit`}
                        >
                          Editar
                        </Link>
                        {' · '}
                        <button
                          type="button"
                          className="link danger"
                          onClick={() => handleDelete(product)}
                        >
                          Eliminar
                        </button>
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
              {!filtered.length ? (
                <tr>
                  <td colSpan={7} className="empty">
                    No hay productos que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
