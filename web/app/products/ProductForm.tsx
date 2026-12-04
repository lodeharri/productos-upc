'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ApiError,
  createProduct,
  getCategories,
  getProducts,
  getSubCategories,
  updateProduct,
} from '../../lib/api';
import { isoToLocalInput, localInputToIso } from '../../lib/format';
import { useSession } from '../../lib/session';
import type {
  Category,
  Product,
  ProductPayload,
  SubCategory,
} from '../../lib/types';

type Mode = 'create' | 'edit';

interface ProductFormProps {
  mode: Mode;
  product?: Product;
}

type FormValues = {
  upcDescription: string;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
};

export function ProductForm({ mode, product }: ProductFormProps) {
  const router = useRouter();
  const { user } = useSession();
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [values, setValues] = useState<FormValues>({
    upcDescription: product?.upcDescription ?? '',
    upcCode: product?.upcCode ?? '',
    categoryCode: product?.categoryCode ?? '',
    subCategoryCode: product?.subCategoryCode ?? '',
    dateAdded: isoToLocalInput(product?.dateAdded ?? new Date().toISOString()),
    updatedDate: isoToLocalInput(
      product?.updatedDate ?? new Date().toISOString(),
    ),
    addedBy: product?.addedBy ?? user?.username ?? '',
    modifiedBy: product?.modifiedBy ?? user?.username ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!values.categoryCode) {
      setSubCategories([]);
      return;
    }

    let active = true;
    getSubCategories(values.categoryCode)
      .then((items) => {
        if (active) setSubCategories(items);
      })
      .catch(() => {
        if (active) setSubCategories([]);
      });

    return () => {
      active = false;
    };
  }, [values.categoryCode]);

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleCategoryChange(categoryCode: string) {
    setValues((current) => ({
      ...current,
      categoryCode,
      subCategoryCode: '',
    }));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};

    if (!values.upcDescription.trim()) {
      next.upcDescription = 'La descripción es obligatoria';
    }
    if (!/^\d{12}$/.test(values.upcCode.trim())) {
      next.upcCode = 'El UPC debe ser un número de 12 dígitos';
    }
    if (!values.categoryCode) {
      next.categoryCode = 'Selecciona una categoría';
    }
    if (!values.subCategoryCode) {
      next.subCategoryCode = 'Selecciona una subcategoría';
    }
    if (!values.dateAdded) {
      next.dateAdded = 'La fecha de alta es obligatoria';
    }
    if (!values.updatedDate) {
      next.updatedDate = 'La fecha de modificación es obligatoria';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError(null);

    if (!validate()) return;

    setSaving(true);
    try {
      const all = await getProducts();
      const upc = values.upcCode.trim();
      const duplicate = all.find(
        (item) => item.upcCode === upc && item.id !== product?.id,
      );

      if (duplicate) {
        setErrors((current) => ({
          ...current,
          upcCode: `El UPC ${upc} ya existe en el catálogo`,
        }));
        return;
      }

      const payload: ProductPayload = {
        upcCode: upc,
        upcDescription: values.upcDescription.trim(),
        categoryCode: values.categoryCode,
        subCategoryCode: values.subCategoryCode,
        dateAdded: localInputToIso(values.dateAdded),
        updatedDate: localInputToIso(values.updatedDate),
        addedBy: values.addedBy.trim() || user?.username || '',
        modifiedBy: values.modifiedBy.trim() || user?.username || '',
      };

      if (mode === 'create') {
        await createProduct(payload);
      } else if (product) {
        await updateProduct(product.id, payload);
      }

      router.push(`/products?success=${mode === 'create' ? 'created' : 'updated'}`);
    } catch (cause) {
      if (cause instanceof ApiError) {
        setApiError(
          cause.detail ? `${cause.message} (${cause.detail})` : cause.message,
        );
      } else {
        setApiError('No se pudo guardar el producto');
      }
    } finally {
      setSaving(false);
    }
  }

  const subCategoriesDisabled =
    !values.categoryCode || subCategories.length === 0;

  return (
    <form className="form card" onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        <label className="field span-2">
          <span>Descripción *</span>
          <input
            value={values.upcDescription}
            onChange={(event) =>
              setField('upcDescription', event.target.value)
            }
            maxLength={120}
            placeholder="Ej. Leche Entera 1L"
          />
          {errors.upcDescription ? (
            <small className="field-error">{errors.upcDescription}</small>
          ) : null}
        </label>

        <label className="field">
          <span>UPC *</span>
          <input
            value={values.upcCode}
            onChange={(event) => setField('upcCode', event.target.value)}
            inputMode="numeric"
            maxLength={12}
            placeholder="12 dígitos"
          />
          {errors.upcCode ? (
            <small className="field-error">{errors.upcCode}</small>
          ) : null}
        </label>

        <label className="field">
          <span>Categoría *</span>
          <select
            value={values.categoryCode}
            onChange={(event) => handleCategoryChange(event.target.value)}
          >
            <option value="">Selecciona…</option>
            {categories.map((category) => (
              <option key={category.code} value={category.code}>
                {category.code}
              </option>
            ))}
          </select>
          {errors.categoryCode ? (
            <small className="field-error">{errors.categoryCode}</small>
          ) : null}
        </label>

        <label className="field">
          <span>Subcategoría *</span>
          <select
            value={values.subCategoryCode}
            onChange={(event) =>
              setField('subCategoryCode', event.target.value)
            }
            disabled={subCategoriesDisabled}
          >
            <option value="">
              {values.categoryCode
                ? 'Selecciona…'
                : 'Primero elige una categoría'}
            </option>
            {subCategories.map((subCategory) => (
              <option key={subCategory.code} value={subCategory.code}>
                {subCategory.code}
              </option>
            ))}
          </select>
          {errors.subCategoryCode ? (
            <small className="field-error">{errors.subCategoryCode}</small>
          ) : null}
        </label>

        <label className="field">
          <span>Fecha de alta *</span>
          <input
            type="datetime-local"
            value={values.dateAdded}
            onChange={(event) => setField('dateAdded', event.target.value)}
          />
          {errors.dateAdded ? (
            <small className="field-error">{errors.dateAdded}</small>
          ) : null}
        </label>

        <label className="field">
          <span>Fecha de modificación *</span>
          <input
            type="datetime-local"
            value={values.updatedDate}
            onChange={(event) => setField('updatedDate', event.target.value)}
          />
          {errors.updatedDate ? (
            <small className="field-error">{errors.updatedDate}</small>
          ) : null}
        </label>

        <label className="field">
          <span>Alta por</span>
          <input
            value={values.addedBy}
            onChange={(event) => setField('addedBy', event.target.value)}
          />
        </label>

        <label className="field">
          <span>Modificado por</span>
          <input
            value={values.modifiedBy}
            onChange={(event) => setField('modifiedBy', event.target.value)}
          />
        </label>
      </div>

      <p className="hint">
        Las fechas se capturan en tu hora local y se guardan en UTC ISO 8601.
        La subcategoría se filtra según la categoría elegida.
      </p>

      {apiError ? <p className="alert error">{apiError}</p> : null}

      <div className="form-actions">
        <button type="submit" className="button primary" disabled={saving}>
          {saving
            ? 'Guardando…'
            : mode === 'create'
              ? 'Crear producto'
              : 'Guardar cambios'}
        </button>
        <Link className="button" href="/products">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
