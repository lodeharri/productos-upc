'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  PageHeader,
} from '../../../components/ui';
import { AppShell } from '../../../components/AppShell';
import { ApiError, deleteProduct, getProduct } from '../../../lib/api';
import { formatUtc } from '../../../lib/format';
import { useProtected } from '../../../lib/session';
import type { Product } from '../../../lib/types';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: sessionLoading } = useProtected();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setProduct(await getProduct(params.id));
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'No se pudo cargar el producto',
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

    setDeleting(true);
    try {
      await deleteProduct(product.id);
      router.replace('/products?success=deleted');
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'No se pudo eliminar',
      );
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  if (sessionLoading) {
    return (
      <AppShell>
        <p className="muted">Cargando sesión…</p>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <p className="muted">Redirigiendo al inicio de sesión…</p>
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

      <PageHeader
        eyebrow="Detalle del producto"
        title={product?.upcDescription || 'Detalle del producto'}
        description={product ? <code>{product.upcCode ?? '—'}</code> : undefined}
        actions={
          user.role === 'admin' && product ? (
            <>
              <Button href={`/products/${product.id}/edit`} prefetch={false}>
                Editar
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => setConfirmOpen(true)}
              >
                Eliminar
              </Button>
            </>
          ) : undefined
        }
      />

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <p className="muted">Cargando producto…</p> : null}

      {product ? (
        <section className="card detail">
          <dl>
            <div>
              <dt>UPC</dt>
              <dd>
                <code>{product.upcCode ?? '—'}</code>
              </dd>
            </div>
            <div>
              <dt>Descripción</dt>
              <dd>{product.upcDescription || '—'}</dd>
            </div>
            <div>
              <dt>Categoría</dt>
              <dd>{product.categoryCode ?? '—'}</dd>
            </div>
            <div>
              <dt>Subcategoría</dt>
              <dd>{product.subCategoryCode ?? '—'}</dd>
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
                <Badge
                  tone={product.status === 'ACTIVE' ? 'success' : 'danger'}
                >
                  {product.status === 'ACTIVE' ? 'ACTIVO' : 'EN REVISIÓN'}
                </Badge>
              </dd>
            </div>
            {product.warnings?.length ? (
              <div className="span-all">
                <dt>Motivos de revisión</dt>
                <dd className="row-warning">{product.warnings.join(' · ')}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title="Eliminar producto"
        description={
          product ? (
            <>
              ¿Seguro que quieres eliminar{' '}
              <strong>
                {product.upcDescription || product.upcCode || 'este producto'}
              </strong>
              ? Esta
              acción no se puede deshacer.
            </>
          ) : undefined
        }
        confirmLabel="Eliminar producto"
        busy={deleting}
        onCancel={() => {
          if (!deleting) setConfirmOpen(false);
        }}
        onConfirm={handleDelete}
      />
    </AppShell>
  );
}
