export type Role = 'admin' | 'manager';

export interface SessionUser {
  id: number;
  username: string;
  role: Role;
}

export interface Product {
  id: number;
  upcCode: string | null;
  upcDescription: string;
  categoryCode: string | null;
  subCategoryCode: string | null;
  dateAdded: string | null;
  updatedDate: string | null;
  addedBy: string;
  modifiedBy: string;
  status: 'ACTIVE' | 'NEEDS_REVIEW';
  warnings?: string[] | null;
  sourceLine?: number | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface Category {
  code: string;
}

export interface SubCategory {
  code: string;
  categoryCode: string;
}

export interface ProductPayload {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}
