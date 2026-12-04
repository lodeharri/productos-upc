export type ImportStatus = 'ACTIVE' | 'NEEDS_REVIEW';

export type RawRecord = Record<string, string>;

export interface NormalizedRow {
  sourceLine: number;
  sourceId: number | null;
  upcCode: string | null;
  upcDescription: string;
  categoryCode: string | null;
  subCategoryCode: string | null;
  dateAdded: Date | null;
  updatedDate: Date | null;
  addedBy: string;
  modifiedBy: string;
  paddedUpc: boolean;
  status: ImportStatus;
  warnings: string[];
  rawData: RawRecord;
}

export interface DuplicateGroup {
  upcCode: string;
  sourceLines: number[];
  keptSourceLine: number;
}

export interface ImportReport {
  totalRows: number;
  active: number;
  needsReview: number;
  categories: number;
  subCategories: number;
  warnings: Record<string, number>;
  duplicates: DuplicateGroup[];
  needsReviewRows: Array<{
    sourceLine: number;
    warnings: string[];
    rawData: RawRecord;
  }>;
}

export interface CatalogPlan {
  rows: NormalizedRow[];
  categories: string[];
  subCategories: Array<{ code: string; categoryCode: string }>;
  report: ImportReport;
}
