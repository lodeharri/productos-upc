import type {
  Category,
  Paginated,
  Product,
  ProductPayload,
  SessionUser,
  SubCategory,
} from './types';

// Same-origin Next.js proxy: the browser never talks to the API directly and
// never sees the JWT or the refresh token.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? '/api';

export class ApiError extends Error {
  status: number;
  detail?: string;

  constructor(status: number, message: string, detail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: Record<string, unknown>;
  skipRefresh?: boolean;
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
  allowRetry = true,
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers:
      options.body !== undefined
        ? { 'Content-Type': 'application/json' }
        : undefined,
    body:
      options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 401 && allowRetry && !options.skipRefresh) {
    const refreshed = await refreshSession();
    if (refreshed) {
      return request<T>(path, options, false);
    }
  }

  const text = await response.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      String(data?.message ?? `Error HTTP ${response.status}`),
      data?.detail as string | undefined,
    );
  }

  return data as unknown as T;
}

export async function login(
  username: string,
  password: string,
): Promise<SessionUser> {
  const data = await request<{ user: SessionUser }>('/auth/login', {
    method: 'POST',
    body: { username, password },
    skipRefresh: true,
  });
  return data.user;
}

export async function logout(): Promise<void> {
  await request('/auth/logout', { method: 'POST', skipRefresh: true });
}

export async function getMe(): Promise<SessionUser | null> {
  try {
    const data = await request<{ user: SessionUser }>('/auth/me');
    return data.user;
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 401) return null;
    throw cause;
  }
}

export interface ProductQuery {
  page?: number;
  limit?: number;
  categoryCode?: string;
  subCategoryCode?: string;
  upcCode?: string;
  search?: string;
  status?: 'ACTIVE' | 'NEEDS_REVIEW';
}

export function getProducts(
  query: ProductQuery = {},
): Promise<Paginated<Product>> {
  const params = new URLSearchParams();

  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  if (query.categoryCode) params.set('categoryCode', query.categoryCode);
  if (query.subCategoryCode) {
    params.set('subCategoryCode', query.subCategoryCode);
  }
  if (query.upcCode) params.set('upcCode', query.upcCode);
  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);

  const suffix = params.toString() ? `?${params.toString()}` : '';
  return request<Paginated<Product>>(`/products${suffix}`);
}

export function getProduct(id: number | string): Promise<Product> {
  return request<Product>(`/products/${id}`);
}

export function createProduct(payload: ProductPayload): Promise<Product> {
  return request<Product>('/products', {
    method: 'POST',
    body: payload as unknown as Record<string, unknown>,
  });
}

export function updateProduct(
  id: number | string,
  payload: ProductPayload,
): Promise<Product> {
  return request<Product>(`/products/${id}`, {
    method: 'PUT',
    body: payload as unknown as Record<string, unknown>,
  });
}

export async function deleteProduct(id: number | string): Promise<void> {
  await request(`/products/${id}`, { method: 'DELETE' });
}

export function getCategories(): Promise<Category[]> {
  return request<Category[]>('/categories');
}

export function getSubCategories(
  categoryCode: string,
): Promise<SubCategory[]> {
  return request<SubCategory[]>(
    `/categories/${encodeURIComponent(categoryCode)}/subcategories`,
  );
}

export function getHealth(): Promise<{
  status: string;
  database: string;
  timestamp: string;
}> {
  return request('/health');
}
