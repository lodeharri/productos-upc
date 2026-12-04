'use client';

import { AppShell } from '../../../components/AppShell';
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
      <section className="page-heading">
        <div>
          <span className="eyebrow">Catálogo</span>
          <h1>Nuevo producto</h1>
        </div>
      </section>
      <ProductForm mode="create" />
    </AppShell>
  );
}
