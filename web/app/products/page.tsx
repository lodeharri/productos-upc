'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  deleteProduct,
  getCategories,
  getProducts,
  getSubCategories,
} from '../../lib/api';
import { formatUtcShort } from '../../lib/format';
import { useProtected } from '../../lib/session';
import type {
  Category,
  PaginationMeta,
  Product,
  SubCategory,
} from '../../lib/types';
import { AppShell } from '../../components/AppShell';
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  PageHeader,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui';

const PAGE_SIZE = 30;

export default function ProductsPage() {
  const { user, loading: sessionLoading } = useProtected();
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [categoryCode, setCategoryCode] = useState('');
  const [subCategoryCode, setSubCategoryCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [ready, setReady] = useState(false);
  const [draftCategoryCode, setDraftCategoryCode] = useState('');
  const [draftSubCategoryCode, setDraftSubCategoryCode] = useState('');
  const [search, setSearch] = useState('');
  const [draftSearch, setDraftSearch] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'NEEDS_REVIEW'>('ACTIVE');
  const subCategoryCache = useRef<Map<string, SubCategory[]>>(new Map());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getProducts({
        page,
        limit: PAGE_SIZE,
        categoryCode: categoryCode || undefined,
        subCategoryCode: subCategoryCode || undefined,
        search: search || undefined,
        status,
      });
      setProducts(result.data);
      setMeta(result.meta);
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'No se pudo cargar el catálogo',
      );
    } finally {
      setLoading(false);
    }
  }, [page, categoryCode, subCategoryCode, search, status]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlPage = Number(params.get('page'));
    const urlCategory = params.get('categoryCode');
    const urlSubCategory = params.get('subCategoryCode');
    const urlSearch = params.get('search') ?? '';
    const urlStatus = params.get('status');

    if (Number.isInteger(urlPage) && urlPage > 1) setPage(urlPage);
    if (urlStatus === 'NEEDS_REVIEW') setStatus('NEEDS_REVIEW');
    if (urlCategory) {
      setCategoryCode(urlCategory);
      setDraftCategoryCode(urlCategory);
    }
    if (urlSubCategory) {
      setSubCategoryCode(urlSubCategory);
      setDraftSubCategoryCode(urlSubCategory);
    }
    if (urlSearch) {
      setSearch(urlSearch);
      setDraftSearch(urlSearch);
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !user) return;

    const params = new URLSearchParams(window.location.search);
    if (page > 1) params.set('page', String(page));
    else params.delete('page');
    if (categoryCode) params.set('categoryCode', categoryCode);
    else params.delete('categoryCode');
    if (subCategoryCode) params.set('subCategoryCode', subCategoryCode);
    else params.delete('subCategoryCode');
    if (search) params.set('search', search);
    else params.delete('search');
    if (status === 'NEEDS_REVIEW') params.set('status', status);
    else params.delete('status');

    const query = params.toString();
    window.history.replaceState(
      null,
      '',
      `/products${query ? `?${query}` : ''}`,
    );
  }, [ready, user, page, categoryCode, subCategoryCode, search, status]);

  useEffect(() => {
    if (!sessionLoading && user && ready) {
      load();
    }
  }, [sessionLoading, user, ready, load]);

  useEffect(() => {
    if (!user) return;
    getCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (!draftCategoryCode) {
      setSubCategories([]);
      return;
    }

    const cached = subCategoryCache.current.get(draftCategoryCode);
    if (cached) {
      setSubCategories(cached);
      return;
    }

    let active = true;
    getSubCategories(draftCategoryCode)
      .then((items) => {
        if (!active) return;
        subCategoryCache.current.set(draftCategoryCode, items);
        setSubCategories(items);
      })
      .catch(() => {
        if (active) setSubCategories([]);
      });

    return () => {
      active = false;
    };
  }, [user, draftCategoryCode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get('success');
    if (success === 'created') setMessage('Producto creado correctamente');
    if (success === 'updated') setMessage('Producto actualizado correctamente');
    if (success === 'deleted') setMessage('Producto eliminado correctamente');
  }, []);

  function handleCategoryChange(value: string) {
    setDraftCategoryCode(value);
    setDraftSubCategoryCode('');
  }

  function handleSubCategoryChange(value: string) {
    setDraftSubCategoryCode(value);
  }

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(draftSearch.trim());
    setCategoryCode(draftCategoryCode);
    setSubCategoryCode(draftSubCategoryCode);
    setPage(1);
    setMessage(null);
  }

  function clearFilters() {
    setDraftSearch('');
    setSearch('');
    setDraftCategoryCode('');
    setDraftSubCategoryCode('');
    setCategoryCode('');
    setSubCategoryCode('');
    setPage(1);
    setMessage(null);
  }

  function changeStatus(next: 'ACTIVE' | 'NEEDS_REVIEW') {
    if (next === status) return;
    setStatus(next);
    setPage(1);
    setDraftSearch('');
    setSearch('');
    setDraftCategoryCode('');
    setDraftSubCategoryCode('');
    setCategoryCode('');
    setSubCategoryCode('');
    setMessage(null);
  }

  async function confirmDelete() {
    if (!toDelete) return;

    setDeleting(true);
    setError(null);
    setMessage(null);

    try {
      await deleteProduct(toDelete.id);
      setToDelete(null);
      setMessage('Producto eliminado correctamente');

      if (products.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await load();
      }
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'No se pudo eliminar',
      );
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const isAdmin = user?.role === 'admin';
  const hasFilters = Boolean(search || categoryCode || subCategoryCode);
  const filterSummary = [
    search ? `“${search}”` : null,
    categoryCode ? `categoría ${categoryCode}` : null,
    subCategoryCode ? `subcategoría ${subCategoryCode}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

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
      <PageHeader
        eyebrow={status === 'NEEDS_REVIEW' ? 'Revisión' : 'Catálogo'}
        title={status === 'NEEDS_REVIEW' ? 'Productos en revisión' : 'Productos'}
        description={
          status === 'NEEDS_REVIEW'
            ? `${meta?.total ?? 0} productos en revisión. Corrige los datos o elimínalos; no aparecen en el catálogo.`
            : hasFilters
              ? `${meta?.total ?? 0} resultados para los filtros aplicados.`
              : `${meta?.total ?? 0} productos activos. Los registros en revisión no se muestran por la API.`
        }
        actions={
          isAdmin ? (
            <>
              <div
                className="view-toggle"
                role="group"
                aria-label="Vista de productos"
              >
                <FilterChip
                  active={status === 'ACTIVE'}
                  onClick={() => changeStatus('ACTIVE')}
                >
                  Catálogo
                </FilterChip>
                <FilterChip
                  active={status === 'NEEDS_REVIEW'}
                  onClick={() => changeStatus('NEEDS_REVIEW')}
                >
                  En revisión
                </FilterChip>
              </div>
              <Button href="/products/new" variant="primary" prefetch={false}>
                + Nuevo producto
              </Button>
            </>
          ) : undefined
        }
      />

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <form className="filters card" onSubmit={applyFilters}>
        <div className="filter-main">
          <div className="filter-search">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              id="filter-search"
              type="search"
              value={draftSearch}
              onChange={(event) => setDraftSearch(event.target.value)}
              placeholder="Buscar por nombre o UPC…"
              aria-label="Buscar por nombre o UPC"
              maxLength={100}
            />
          </div>

          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Filtrando…' : 'Filtrar'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={clearFilters}
            disabled={
              !draftSearch &&
              !draftCategoryCode &&
              !draftSubCategoryCode &&
              !search &&
              !categoryCode &&
              !subCategoryCode
            }
          >
            Limpiar
          </Button>
        </div>

        <div className="filter-secondary">
          <div className="filter-group">
            <span className="filter-label">Categoría</span>
            <div
              className="filter-chips"
              role="group"
              aria-label="Filtrar por categoría"
            >
              <FilterChip
                active={!draftCategoryCode}
                onClick={() => handleCategoryChange('')}
              >
                Todas
              </FilterChip>
              {categories.map((category) => (
                <FilterChip
                  key={category.code}
                  active={draftCategoryCode === category.code}
                  onClick={() => handleCategoryChange(category.code)}
                >
                  {category.code}
                </FilterChip>
              ))}
            </div>
          </div>

          {draftCategoryCode ? (
            <div className="filter-group filter-subcategory">
              <label className="filter-label" htmlFor="filter-subcategory">
                Subcategoría
              </label>
              <select
                id="filter-subcategory"
                value={draftSubCategoryCode}
                onChange={(event) =>
                  handleSubCategoryChange(event.target.value)
                }
                disabled={subCategories.length === 0}
              >
                <option value="">Todas</option>
                {subCategories.map((subCategory) => (
                  <option key={subCategory.code} value={subCategory.code}>
                    {subCategory.code}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>

        <p className="hint">
          Busca por nombre o UPC. Los filtros se aplican con Filtrar.
        </p>
      </form>

      {loading && meta === null ? (
        <p className="muted">Cargando productos…</p>
      ) : meta && !loading && products.length === 0 ? (
        <EmptyState
          title={
            status === 'NEEDS_REVIEW'
              ? 'No hay productos en revisión'
              : hasFilters
                ? 'No encontramos productos'
                : 'No hay productos activos'
          }
          description={
            status === 'NEEDS_REVIEW' && !hasFilters
              ? 'Todos los registros del catálogo están activos.'
              : hasFilters
                ? `No hay coincidencias para ${filterSummary}. Prueba con otro término o limpia los filtros.`
                : 'El catálogo no tiene productos activos. Revisa la carga inicial.'
          }
          action={
            hasFilters ? (
              <Button type="button" variant="primary" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : status === 'NEEDS_REVIEW' && isAdmin ? (
              <Button type="button" onClick={() => changeStatus('ACTIVE')}>
                Ver catálogo
              </Button>
            ) : isAdmin ? (
              <Button type="button" onClick={() => changeStatus('NEEDS_REVIEW')}>
                Ver en revisión
              </Button>
            ) : undefined
          }
        />
      ) : meta ? (
        <>
          <div
            className={`table-region ${loading ? 'is-loading' : ''}`}
            aria-busy={loading}
          >
            <Table className="products-table">
            <colgroup>
              <col className="col-description" />
              <col className="col-upc" />
              <col className="col-category" />
              <col className="col-subcategory" />
              <col className="col-date" />
              <col className="col-date" />
              <col className="col-actions" />
            </colgroup>
            <TableHead>
              <TableRow>
                <TableHeader>Descripción</TableHeader>
                <TableHeader>UPC</TableHeader>
                <TableHeader>Categoría</TableHeader>
                <TableHeader>Subcategoría</TableHeader>
                <TableHeader>Alta (UTC)</TableHeader>
                <TableHeader>Modificación (UTC)</TableHeader>
                <TableHeader className="right">Acciones</TableHeader>
              </TableRow>
            </TableHead>

            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="strong">
                    {product.upcDescription || '—'}
                    {product.status === 'NEEDS_REVIEW' ? (
                      <span className="row-warning">
                        {product.warnings?.length
                          ? product.warnings.join(' · ')
                          : 'Requiere revisión'}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <code>{product.upcCode ?? '—'}</code>
                  </TableCell>
                  <TableCell>{product.categoryCode ?? '—'}</TableCell>
                  <TableCell>{product.subCategoryCode ?? '—'}</TableCell>
                  <TableCell className="nowrap">
                    {formatUtcShort(product.dateAdded)}
                  </TableCell>
                  <TableCell className="nowrap">
                    {formatUtcShort(product.updatedDate)}
                  </TableCell>
                  <TableCell className="right nowrap">
                    <div className="table-actions">
                      <Button
                        href={`/products/${product.id}`}
                        size="sm"
                        variant="ghost"
                        prefetch={false}
                      >
                        Ver
                      </Button>
                      {isAdmin ? (
                        <Button
                          href={`/products/${product.id}/edit`}
                          size="sm"
                          variant="ghost"
                          prefetch={false}
                        >
                          Editar
                        </Button>
                      ) : null}
                      {isAdmin ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          onClick={() => setToDelete(product)}
                        >
                          Eliminar
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}

              {!products.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="empty">
                    {status === 'NEEDS_REVIEW'
                      ? 'No hay productos en revisión con los filtros seleccionados.'
                      : 'No hay productos con los filtros seleccionados.'}
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
            </Table>
            {loading ? (
              <div className="table-loading">Actualizando…</div>
            ) : null}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </>
      ) : null}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar producto"
        description={
          toDelete ? (
            <>
              ¿Seguro que quieres eliminar{' '}
              <strong>{toDelete.upcDescription || toDelete.upcCode}</strong>?
              Esta acción no se puede deshacer.
            </>
          ) : undefined
        }
        confirmLabel="Eliminar producto"
        busy={deleting}
        onCancel={() => {
          if (!deleting) setToDelete(null);
        }}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
}
