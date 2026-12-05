import type {
  Category,
  Paginated,
  Product,
  ProductPayload,
  SubCategory,
} from './types';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';
const JWT_SECRET =
  process.env.NEXT_PUBLIC_JWT_SECRET ?? 'dev-jwt-secret-change-me';
const TOKEN_KEY = 'productos-upc.token';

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

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
}

export function decodeToken(
  token: string,
): { sub: number; username: string; role: 'admin' | 'manager' } | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      '=',
    );
    const parsed = JSON.parse(window.atob(padded));
    if (!parsed?.username || !parsed?.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: Record<string, unknown>;
    authenticated?: boolean;
  } = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const token = getToken();
  const headers: Record<string, string> = {
    'X-Jwt-Secret': JWT_SECRET,
  };

  let body = options.body;
  if (token && options.authenticated !== false) {
    if (method === 'GET') {
      headers.Authorization = `Bearer ${token}`;
    } else {
      body = { ...(body ?? {}), token };
    }
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    cache: 'no-store',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.message ?? `Error HTTP ${response.status}`,
      data?.detail,
    );
  }

  return data as T;
}

export async function login(
  username: string,
  password: string,
): Promise<string> {
  const query = new URLSearchParams({ username, password });
  const response = await fetch(`${API_URL}/auth/login?${query.toString()}`, {
    headers: { 'X-Jwt-Secret': JWT_SECRET },
    cache: 'no-store',
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.message ?? 'No se pudo iniciar sesión',
      data?.detail,
    );
  }

  return data.accessToken as string;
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

export function getProducts(query: ProductQuery = {}): Promise<Paginated<Product>> {
  const params = new URLSearchParams();

  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  if (query.categoryCode) params.set('categoryCode', query.categoryCode);
  if (query.subCategoryCode) params.set('subCategoryCode', query.subCategoryCode);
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
  // El endpoint es GET, y el navegador no permite body en GET. El guard acepta
  // el token por Authorization en lecturas, así que se usa ese header.
  await request(`/products/${id}/delete`, { method: 'GET' });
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
