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
  Field,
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
  }, [page, categoryCode, subCategoryCode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlPage = Number(params.get('page'));
    const urlCategory = params.get('categoryCode');
    const urlSubCategory = params.get('subCategoryCode');

    if (Number.isInteger(urlPage) && urlPage > 1) setPage(urlPage);
    if (urlCategory) {
      setCategoryCode(urlCategory);
      setDraftCategoryCode(urlCategory);
    }
    if (urlSubCategory) {
      setSubCategoryCode(urlSubCategory);
      setDraftSubCategoryCode(urlSubCategory);
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;

    const params = new URLSearchParams(window.location.search);
    if (page > 1) params.set('page', String(page));
    else params.delete('page');
    if (categoryCode) params.set('categoryCode', categoryCode);
    else params.delete('categoryCode');
    if (subCategoryCode) params.set('subCategoryCode', subCategoryCode);
    else params.delete('subCategoryCode');

    const query = params.toString();
    window.history.replaceState(
      null,
      '',
      `/products${query ? `?${query}` : ''}`,
    );
  }, [ready, page, categoryCode, subCategoryCode]);

  useEffect(() => {
    if (!sessionLoading && user && ready) {
      load();
    }
  }, [sessionLoading, user, ready, load]);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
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
  }, [draftCategoryCode]);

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
    setCategoryCode(draftCategoryCode);
    setSubCategoryCode(draftSubCategoryCode);
    setPage(1);
    setMessage(null);
  }

  function clearFilters() {
    setDraftCategoryCode('');
    setDraftSubCategoryCode('');
    setCategoryCode('');
    setSubCategoryCode('');
    setPage(1);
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

  if (sessionLoading || !user) {
    return (
      <AppShell>
        <p className="muted">Cargando sesión…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Catálogo"
        title="Productos"
        description={`${meta?.total ?? 0} productos activos. Los registros en revisión no se muestran por la API.`}
        actions={
          isAdmin ? (
            <Button href="/products/new" variant="primary">
              + Nuevo producto
            </Button>
          ) : undefined
        }
      />

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <form className="filters card" onSubmit={applyFilters}>
        <div className="filters-grid">
          <Field label="Categoría" htmlFor="filter-category">
            <select
              id="filter-category"
              value={draftCategoryCode}
              onChange={(event) => handleCategoryChange(event.target.value)}
            >
              <option value="">Todas</option>
              {categories.map((category) => (
                <option key={category.code} value={category.code}>
                  {category.code}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Subcategoría" htmlFor="filter-subcategory">
            <select
              id="filter-subcategory"
              value={draftSubCategoryCode}
              onChange={(event) => handleSubCategoryChange(event.target.value)}
              disabled={!draftCategoryCode || subCategories.length === 0}
            >
              <option value="">
                {draftCategoryCode ? 'Todas' : 'Primero elige una categoría'}
              </option>
              {subCategories.map((subCategory) => (
                <option key={subCategory.code} value={subCategory.code}>
                  {subCategory.code}
                </option>
              ))}
            </select>
          </Field>

          <div className="filters-actions">
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? 'Filtrando…' : 'Filtrar'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={clearFilters}
              disabled={
                !draftCategoryCode &&
                !draftSubCategoryCode &&
                !categoryCode &&
                !subCategoryCode
              }
            >
              Limpiar filtros
            </Button>
          </div>
        </div>
        <p className="hint">
          Los criterios se aplican con el botón Filtrar; cambiar la selección no
          consulta la API.
        </p>
      </form>

      {loading && meta === null ? (
        <p className="muted">Cargando productos…</p>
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
                  </TableCell>
                  <TableCell>
                    <code>{product.upcCode}</code>
                  </TableCell>
                  <TableCell>{product.categoryCode}</TableCell>
                  <TableCell>{product.subCategoryCode}</TableCell>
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
                      >
                        Ver
                      </Button>
                      {isAdmin ? (
                        <Button
                          href={`/products/${product.id}/edit`}
                          size="sm"
                          variant="ghost"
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
                    No hay productos con los filtros seleccionados.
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
