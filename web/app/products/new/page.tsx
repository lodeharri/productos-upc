'use client';

import Link from 'next/link';
import { AppShell } from '../../../components/AppShell';
import { PageHeader } from '../../../components/ui';
import { useProtected } from '../../../lib/session';
import { ProductForm } from '../ProductForm';

export default function NewProductPage() {
  const { user, loading } = useProtected('admin');

  if (loading || !user || user.role !== 'admin') {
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
      <PageHeader eyebrow="Catálogo" title="Nuevo producto" />
      <ProductForm mode="create" />
    </AppShell>
  );
}
