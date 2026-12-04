'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ApiError, deleteProduct, getProduct } from '../../../lib/api';
import { formatUtc } from '../../../lib/format';
import { useProtected } from '../../../lib/session';
import type { Product } from '../../../lib/types';
import { AppShell } from '../../../components/AppShell';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: sessionLoading } = useProtected();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setProduct(await getProduct(params.id));
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'No se pudo cargar el producto',
      );
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    if (!sessionLoading && user) load();
  }, [sessionLoading, user, load]);

  async function handleDelete() {
    if (!product) return;
    if (!window.confirm(`¿Eliminar "${product.upcDescription}"?`)) return;
    try {
      await deleteProduct(product.id);
      router.replace('/products?success=deleted');
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'No se pudo eliminar',
      );
    }
  }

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
          <Link className="link" href="/products">
            ← Volver al catálogo
          </Link>
          <h1>{product?.upcDescription || 'Detalle del producto'}</h1>
        </div>
        {user.role === 'admin' && product ? (
          <div className="heading-actions">
            <Link className="button" href={`/products/${product.id}/edit`}>
              Editar
            </Link>
            <button className="button danger" onClick={handleDelete}>
              Eliminar
            </button>
          </div>
        ) : null}
      </section>

      {error ? <p className="alert error">{error}</p> : null}
      {loading ? <p className="muted">Cargando producto…</p> : null}

      {product ? (
        <section className="card detail">
          <dl>
            <div>
              <dt>UPC</dt>
              <dd>
                <code>{product.upcCode}</code>
              </dd>
            </div>
            <div>
              <dt>Descripción</dt>
              <dd>{product.upcDescription || '—'}</dd>
            </div>
            <div>
              <dt>Categoría</dt>
              <dd>{product.categoryCode}</dd>
            </div>
            <div>
              <dt>Subcategoría</dt>
              <dd>{product.subCategoryCode}</dd>
            </div>
            <div>
              <dt>Fecha de alta</dt>
              <dd>{formatUtc(product.dateAdded)}</dd>
            </div>
            <div>
              <dt>Fecha de modificación</dt>
              <dd>{formatUtc(product.updatedDate)}</dd>
            </div>
            <div>
              <dt>Alta por</dt>
              <dd>{product.addedBy || '—'}</dd>
            </div>
            <div>
              <dt>Modificado por</dt>
              <dd>{product.modifiedBy || '—'}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <span className="badge">{product.status}</span>
              </dd>
            </div>
          </dl>
        </section>
      ) : null}
    </AppShell>
  );
}
