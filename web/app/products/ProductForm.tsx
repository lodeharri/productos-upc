'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Field } from '../../components/ui';
import {
  ApiError,
  createProduct,
  getCategories,
  getProducts,
  getSubCategories,
  updateProduct,
} from '../../lib/api';
import { isoToUtcInput, utcInputToIso } from '../../lib/format';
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
    dateAdded: isoToUtcInput(product?.dateAdded ?? new Date().toISOString()),
    updatedDate: isoToUtcInput(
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
      const upc = values.upcCode.trim();
      const matches = await getProducts({ upcCode: upc, limit: 1 });
      const duplicate = matches.data.find((item) => item.id !== product?.id);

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
        dateAdded: utcInputToIso(values.dateAdded),
        updatedDate: utcInputToIso(values.updatedDate),
        addedBy: values.addedBy.trim() || user?.username || '',
        modifiedBy: values.modifiedBy.trim() || user?.username || '',
      };

      if (mode === 'create') {
        await createProduct(payload);
      } else if (product) {
        await updateProduct(product.id, payload);
      }

      router.push(
        `/products?success=${mode === 'create' ? 'created' : 'updated'}`,
      );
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

  const subCategoriesDisabled = !values.categoryCode || !subCategories.length;

  return (
    <form className="form card" onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        <Field
          label="Descripción *"
          htmlFor="upcDescription"
          error={errors.upcDescription}
          className="span-2"
        >
          <input
            id="upcDescription"
            value={values.upcDescription}
            onChange={(event) =>
              setField('upcDescription', event.target.value)
            }
            maxLength={120}
            placeholder="Ej. Leche Entera 1L"
          />
        </Field>

        <Field label="UPC *" htmlFor="upcCode" error={errors.upcCode}>
          <input
            id="upcCode"
            value={values.upcCode}
            onChange={(event) => setField('upcCode', event.target.value)}
            inputMode="numeric"
            maxLength={12}
            placeholder="12 dígitos"
          />
        </Field>

        <Field
          label="Categoría *"
          htmlFor="categoryCode"
          error={errors.categoryCode}
        >
          <select
            id="categoryCode"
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
        </Field>

        <Field
          label="Subcategoría *"
          htmlFor="subCategoryCode"
          error={errors.subCategoryCode}
        >
          <select
            id="subCategoryCode"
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
        </Field>

        <Field
          label="Fecha de alta (UTC) *"
          htmlFor="dateAdded"
          error={errors.dateAdded}
        >
          <input
            id="dateAdded"
            type="datetime-local"
            value={values.dateAdded}
            onChange={(event) => setField('dateAdded', event.target.value)}
          />
        </Field>

        <Field
          label="Fecha de modificación (UTC) *"
          htmlFor="updatedDate"
          error={errors.updatedDate}
        >
          <input
            id="updatedDate"
            type="datetime-local"
            value={values.updatedDate}
            onChange={(event) => setField('updatedDate', event.target.value)}
          />
        </Field>

        <Field label="Alta por" htmlFor="addedBy">
          <input
            id="addedBy"
            value={values.addedBy}
            onChange={(event) => setField('addedBy', event.target.value)}
          />
        </Field>

        <Field label="Modificado por" htmlFor="modifiedBy">
          <input
            id="modifiedBy"
            value={values.modifiedBy}
            onChange={(event) => setField('modifiedBy', event.target.value)}
          />
        </Field>
      </div>

      <p className="hint">
        Las fechas se capturan y muestran en UTC (ISO 8601); no se convierten
        a la zona horaria del navegador. La subcategoría se filtra según la
        categoría elegida.
      </p>

      {apiError ? <Alert tone="error">{apiError}</Alert> : null}

      <div className="form-actions">
        <Button type="submit" variant="primary" disabled={saving}>
          {saving
            ? 'Guardando…'
            : mode === 'create'
              ? 'Crear producto'
              : 'Guardar cambios'}
        </Button>
        <Button href="/products">Cancelar</Button>
      </div>
    </form>
  );
}
