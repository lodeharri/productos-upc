import { readFileSync } from 'node:fs';
import { parse } from 'csv-parse/sync';
import {
  CatalogPlan,
  DuplicateGroup,
  ImportReport,
  NormalizedRow,
  RawRecord,
} from './catalog-import.types';

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const LOCAL_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/;
const SCIENTIFIC = /^\d+(\.\d+)?[eE]\+?\d+$/;

export function normalizeUpc(value: string): {
  upc: string | null;
  padded: boolean;
  warnings: string[];
} {
  const warnings: string[] = [];
  let raw = (value ?? '').trim();

  if (!raw) {
    return { upc: null, padded: false, warnings: ['upc_vacio'] };
  }

  if (SCIENTIFIC.test(raw)) {
    raw = Math.round(Number(raw)).toString();
    warnings.push('upc_notacion_cientifica');
  }

  if (/[Oo]/.test(raw)) {
    raw = raw.replace(/[Oo]/g, '0');
    warnings.push('upc_letra_o');
  }

  if (!/^\d+$/.test(raw)) {
    return { upc: null, padded: false, warnings: [...warnings, 'upc_no_numerico'] };
  }

  if (raw.length > 12) {
    return {
      upc: null,
      padded: false,
      warnings: [...warnings, 'upc_longitud_invalida'],
    };
  }

  if (raw.length < 12) {
    return {
      upc: raw.padStart(12, '0'),
      padded: true,
      warnings: [...warnings, 'upc_padding'],
    };
  }

  return { upc: raw, padded: false, warnings };
}

export function normalizeDate(value: string): {
  date: Date | null;
  warning?: string;
} {
  const raw = (value ?? '').trim();
  if (!raw) return { date: null, warning: 'fecha_vacia' };

  if (ISO_UTC.test(raw)) {
    const date = new Date(raw);
    if (!Number.isNaN(date.getTime())) return { date };
  }

  const match = raw.match(LOCAL_DATE);
  if (match) {
    const [, day, month, year, hour, minute] = match;
    const date = new Date(
      Date.UTC(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute),
        0,
      ),
    );
    if (!Number.isNaN(date.getTime())) {
      return { date, warning: 'fecha_normalizada' };
    }
  }

  return { date: null, warning: 'fecha_invalida' };
}

export function normalizeClassification(
  categoryValue: string,
  subCategoryValue: string,
): {
  categoryCode: string | null;
  subCategoryCode: string | null;
  warnings: string[];
} {
  const warnings: string[] = [];
  let categoryCode = (categoryValue ?? '').trim().toUpperCase();
  const subCategoryCode = (subCategoryValue ?? '').trim().toUpperCase();

  if (subCategoryCode.includes('-')) {
    const prefix = subCategoryCode.split('-')[0];
    if (categoryCode !== prefix) {
      warnings.push('categoria_derivada');
      categoryCode = prefix;
    }
  }

  if (!categoryCode) warnings.push('categoria_vacia');
  if (!subCategoryCode) warnings.push('subcategoria_vacia');

  return {
    categoryCode: categoryCode || null,
    subCategoryCode: subCategoryCode || null,
    warnings,
  };
}

function parseCsvLine(line: string): string[] {
  if (!line.trim()) return [];
  const records = parse(line, {
    bom: true,
    relax_column_count: true,
    skip_empty_lines: false,
  }) as string[][];
  return records[0] ?? [];
}

function repairColumns(fields: string[]): { fields: string[]; repaired: boolean } {
  if (fields.length === 10) {
    return {
      fields: [fields[0], `${fields[1]},${fields[2]}`, ...fields.slice(3)],
      repaired: true,
    };
  }
  return { fields, repaired: false };
}

function toRecord(header: string[], fields: string[]): RawRecord {
  return header.reduce<RawRecord>((acc, key, index) => {
    acc[key] = fields[index] ?? '';
    return acc;
  }, {});
}

export function readCatalogCsv(csvPath: string): CatalogPlan {
  const content = readFileSync(csvPath, 'utf8');
  const lines = content.split(/\r?\n/);
  const header = parseCsvLine(lines[0] ?? '');

  const rows: NormalizedRow[] = [];

  for (let index = 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) continue;
    const sourceLine = index + 1;
    const parsedFields = parseCsvLine(line);
    const { fields, repaired } = repairColumns(parsedFields);

    if (fields.length !== header.length) {
      rows.push({
        sourceLine,
        sourceId: null,
        upcCode: null,
        upcDescription: '',
        categoryCode: null,
        subCategoryCode: null,
        dateAdded: null,
        updatedDate: null,
        addedBy: '',
        modifiedBy: '',
        paddedUpc: false,
        status: 'NEEDS_REVIEW',
        warnings: ['columnas_invalidas'],
        rawData: { __raw: line },
      });
      continue;
    }

    const rawData = toRecord(header, fields);
    const warnings: string[] = [];
    if (repaired) warnings.push('fila_desplazada');

    const upc = normalizeUpc(rawData.UpcCode ?? '');
    warnings.push(...upc.warnings);

    const dateAdded = normalizeDate(rawData.DateAdded ?? '');
    if (dateAdded.warning) warnings.push(dateAdded.warning);

    const updatedDate = normalizeDate(rawData.UpdatedDate ?? '');
    if (updatedDate.warning) warnings.push(updatedDate.warning);

    const classification = normalizeClassification(
      rawData.CategoryCode ?? '',
      rawData.SubCategoryCode ?? '',
    );
    warnings.push(...classification.warnings);

    const upcDescription = (rawData.UpcDescription ?? '').trim();
    if (!upcDescription) warnings.push('descripcion_vacia');

    const sourceId = Number.parseInt(rawData.Id ?? '', 10);
    const blocking =
      !upc.upc ||
      !dateAdded.date ||
      !updatedDate.date ||
      !classification.subCategoryCode ||
      !classification.categoryCode;

    rows.push({
      sourceLine,
      sourceId: Number.isNaN(sourceId) ? null : sourceId,
      upcCode: upc.upc,
      upcDescription,
      categoryCode: classification.categoryCode,
      subCategoryCode: classification.subCategoryCode,
      dateAdded: dateAdded.date,
      updatedDate: updatedDate.date,
      addedBy: (rawData.AddedBy ?? '').trim(),
      modifiedBy: (rawData.ModifiedBy ?? '').trim(),
      paddedUpc: upc.padded,
      status: blocking ? 'NEEDS_REVIEW' : 'ACTIVE',
      warnings,
      rawData,
    });
  }

  const duplicates = markDuplicates(rows);
  const categorySet = new Set<string>();
  const subCategories = new Map<string, string>();
  for (const row of rows) {
    if (row.categoryCode) categorySet.add(row.categoryCode);
    if (row.categoryCode && row.subCategoryCode) {
      subCategories.set(row.subCategoryCode, row.categoryCode);
    }
  }

  const warnings: Record<string, number> = {};
  for (const row of rows) {
    for (const warning of row.warnings) {
      warnings[warning] = (warnings[warning] ?? 0) + 1;
    }
  }

  const report: ImportReport = {
    totalRows: rows.length,
    active: rows.filter((row) => row.status === 'ACTIVE').length,
    needsReview: rows.filter((row) => row.status === 'NEEDS_REVIEW').length,
    categories: categorySet.size,
    subCategories: subCategories.size,
    warnings,
    duplicates,
    needsReviewRows: rows
      .filter((row) => row.status === 'NEEDS_REVIEW')
      .map((row) => ({
        sourceLine: row.sourceLine,
        warnings: row.warnings,
        rawData: row.rawData,
      })),
  };

  return {
    rows,
    categories: [...categorySet].sort(),
    subCategories: [...subCategories.entries()]
      .map(([code, categoryCode]) => ({ code, categoryCode }))
      .sort((a, b) => a.code.localeCompare(b.code)),
    report,
  };
}

function markDuplicates(rows: NormalizedRow[]): DuplicateGroup[] {
  const groups = new Map<string, NormalizedRow[]>();
  for (const row of rows) {
    if (!row.upcCode) continue;
    const list = groups.get(row.upcCode) ?? [];
    list.push(row);
    groups.set(row.upcCode, list);
  }

  const duplicates: DuplicateGroup[] = [];

  for (const [upcCode, group] of groups) {
    if (group.length < 2) continue;

    const ordered = [...group].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'ACTIVE' ? -1 : 1;
      if (a.paddedUpc !== b.paddedUpc) return a.paddedUpc ? 1 : -1;
      const aTime = a.updatedDate?.getTime() ?? 0;
      const bTime = b.updatedDate?.getTime() ?? 0;
      if (aTime !== bTime) return bTime - aTime;
      return a.sourceLine - b.sourceLine;
    });

    const kept = ordered[0];
    for (const row of ordered.slice(1)) {
      row.status = 'NEEDS_REVIEW';
      row.warnings.push('duplicado_upc');
      if (row.paddedUpc && !kept.paddedUpc) {
        row.warnings.push('padding_collision');
      }
    }

    duplicates.push({
      upcCode,
      sourceLines: group.map((row) => row.sourceLine).sort((a, b) => a - b),
      keptSourceLine: kept.sourceLine,
    });
  }

  return duplicates.sort((a, b) => a.upcCode.localeCompare(b.upcCode));
}
