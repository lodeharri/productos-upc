'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '../../../../components/AppShell';
import { ApiError, getProduct } from '../../../../lib/api';
import { useProtected } from '../../../../lib/session';
import type { Product } from '../../../../lib/types';
import { ProductForm } from '../../ProductForm';

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const { user, loading: sessionLoading } = useProtected('admin');
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setProduct(await getProduct(params.id));
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'No se pudo cargar el producto',
      );
    }
  }, [params.id]);

  useEffect(() => {
    if (!sessionLoading && user) load();
  }, [sessionLoading, user, load]);

  if (sessionLoading || !user || user.role !== 'admin') {
    return (
      <AppShell>
        <p className="muted">Cargando…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="page-heading">
        <div>
          <span className="eyebrow">Catálogo</span>
          <h1>Editar producto</h1>
        </div>
      </section>
      {error ? <p className="alert error">{error}</p> : null}
      {product ? (
        <ProductForm mode="edit" product={product} />
      ) : (
        <p className="muted">Cargando producto…</p>
      )}
    </AppShell>
  );
}
