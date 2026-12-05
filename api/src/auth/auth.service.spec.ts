import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role } from '@prisma/client';
import { decode } from 'jsonwebtoken';
import { AuthService } from './auth.service';
import { JwtTokenService } from './jwt.service';
import { hashPassword } from './password';
import { PasswordService } from './password.service';
import { RefreshTokenService } from './refresh-token.service';

const SECRET = 'x'.repeat(48);
const ADMIN = {
  id: 7,
  username: 'admin@prueba.local',
  role: Role.admin,
};

describe('AuthService', () => {
  let storedHash: string;

  beforeAll(async () => {
    storedHash = await hashPassword('Admin123!');
  });

  function buildService(user: unknown) {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue(user),
      },
    };

    const jwt = new JwtTokenService(
      new ConfigService({ JWT_SECRET: SECRET }),
    );
    const password = new PasswordService();
    const refresh = {
      issue: jest.fn().mockResolvedValue({
        token: 'refresh-token',
        expiresAt: new Date(Date.now() + 60_000),
      }),
      rotate: jest.fn(),
      revoke: jest.fn().mockResolvedValue(undefined),
      revokeAllForUser: jest.fn().mockResolvedValue(undefined),
    };

    const service = new AuthService(
      prisma as never,
      jwt,
      password,
      refresh as unknown as RefreshTokenService,
    );

    return { service, prisma, refresh };
  }

  it('rechaza un usuario inexistente con mensaje genérico', async () => {
    const { service } = buildService(null);

    const promise = service.login('nadie@prueba.local', 'x');
    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(promise).rejects.toThrow('Credenciales inválidas');
  });

  it('rechaza una contraseña incorrecta con el mismo mensaje', async () => {
    const { service } = buildService({ ...ADMIN, password: storedHash });

    const promise = service.login('admin@prueba.local', 'mala');
    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(promise).rejects.toThrow('Credenciales inválidas');
  });

  it('firma un access token con expiración y rol, y emite refresh', async () => {
    const { service, refresh } = buildService({
      ...ADMIN,
      password: storedHash,
    });

    const result = await service.login('admin@prueba.local', 'Admin123!');
    const payload = decode(result.accessToken) as Record<string, unknown>;

    expect(result.user).toEqual({
      id: ADMIN.id,
      username: ADMIN.username,
      role: ADMIN.role,
    });
    expect(payload.username).toBe(ADMIN.username);
    expect(payload.role).toBe(Role.admin);
    expect(payload.typ).toBe('access');
    expect(typeof payload.exp).toBe('number');
    expect(payload.exp as number).toBeGreaterThan(
      (payload.iat as number) ?? 0,
    );
    expect(result.refreshToken).toBe('refresh-token');
    expect(refresh.issue).toHaveBeenCalledWith(ADMIN.id, {});
  });

  it('rota el refresh token y emite un nuevo access token', async () => {
    const { service, refresh } = buildService({
      ...ADMIN,
      password: storedHash,
    });
    refresh.rotate.mockResolvedValue({
      userId: ADMIN.id,
      token: 'rotated-refresh-token',
      expiresAt: new Date(Date.now() + 60_000),
    });

    const result = await service.refreshSession('old-refresh-token');

    expect(result.refreshToken).toBe('rotated-refresh-token');
    expect(result.user.id).toBe(ADMIN.id);
    expect(refresh.rotate).toHaveBeenCalledWith('old-refresh-token', {});
  });

  it('rechaza un refresh token inválido', async () => {
    const { service, refresh } = buildService(null);
    refresh.rotate.mockResolvedValue(null);

    await expect(
      service.refreshSession('bad-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('revoca el refresh token al cerrar sesión', async () => {
    const { service, refresh } = buildService(null);

    await service.logout('refresh-token');

    expect(refresh.revoke).toHaveBeenCalledWith('refresh-token');
  });
});
