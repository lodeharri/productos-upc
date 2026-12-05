'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppShell } from '../../../../components/AppShell';
import { Alert, PageHeader } from '../../../../components/ui';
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
        cause instanceof ApiError
          ? cause.message
          : 'No se pudo cargar el producto',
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
      <div className="breadcrumb">
        <Link className="link" href="/products" prefetch={false}>
          ← Volver al catálogo
        </Link>
      </div>
      <PageHeader eyebrow="Catálogo" title="Editar producto" />
      {product?.status === 'NEEDS_REVIEW' ? (
        <Alert tone="info">
          Este producto está en revisión. Al guardar pasará al catálogo activo.
        </Alert>
      ) : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {product ? (
        <ProductForm mode="edit" product={product} />
      ) : (
        <p className="muted">Cargando producto…</p>
      )}
    </AppShell>
  );
}
