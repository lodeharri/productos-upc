import { Request, Response } from 'express';
import {
  ACCESS_COOKIE,
  ACCESS_COOKIE_PATH,
  ACCESS_TOKEN_TTL_MS,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
  REFRESH_TOKEN_TTL_MS,
} from './auth.constants';

export function isSecureRequest(request: Request): boolean {
  const forwardedProto = request.headers['x-forwarded-proto'];
  return request.secure || forwardedProto === 'https';
}

function cookieOptions(secure: boolean, path: string, maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure,
    path,
    maxAge,
  };
}

export function setSessionCookies(
  response: Response,
  accessToken: string,
  refreshToken: string,
  secure: boolean,
): void {
  response.cookie(
    ACCESS_COOKIE,
    accessToken,
    cookieOptions(secure, ACCESS_COOKIE_PATH, ACCESS_TOKEN_TTL_MS),
  );
  response.cookie(
    REFRESH_COOKIE,
    refreshToken,
    cookieOptions(secure, REFRESH_COOKIE_PATH, REFRESH_TOKEN_TTL_MS),
  );
}

export function clearSessionCookies(
  response: Response,
  secure: boolean,
): void {
  response.clearCookie(ACCESS_COOKIE, {
    path: ACCESS_COOKIE_PATH,
    httpOnly: true,
    sameSite: 'lax',
    secure,
  });
  response.clearCookie(REFRESH_COOKIE, {
    path: REFRESH_COOKIE_PATH,
    httpOnly: true,
    sameSite: 'lax',
    secure,
  });
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.cookie;
  if (!header) return null;

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    if (key !== name) continue;
    return decodeURIComponent(part.slice(separator + 1).trim());
  }

  return null;
}
