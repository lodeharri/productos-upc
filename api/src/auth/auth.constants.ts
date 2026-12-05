export const ACCESS_COOKIE = 'upc_access';
export const REFRESH_COOKIE = 'upc_refresh';

export const ACCESS_COOKIE_PATH = '/';
// The browser sees the Next same-origin proxy under /api/auth, not the API.
export const REFRESH_COOKIE_PATH = '/api/auth';

export const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
