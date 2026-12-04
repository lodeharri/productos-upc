import {
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { decode } from 'jsonwebtoken';
import { AuthService } from './auth.service';
import { JwtTokenService } from './jwt.service';

function buildService(user: unknown) {
  const prisma = {
    user: {
      findUnique: jest.fn().mockResolvedValue(user),
    },
  } as never;

  return new AuthService(prisma, new JwtTokenService());
}

describe('AuthService', () => {
  it('exige el header X-Jwt-Secret', async () => {
    const service = buildService(null);
    await expect(service.login('admin', 'x', '')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('indica cuando el usuario no existe', async () => {
    const service = buildService(null);
    await expect(
      service.login('nadie@prueba.local', 'x', 'secret'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('indica cuando la contraseña es incorrecta', async () => {
    const service = buildService({
      id: 1,
      username: 'admin@prueba.local',
      password: 'Admin123!',
      role: Role.admin,
    });

    await expect(
      service.login('admin@prueba.local', 'mala', 'secret'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('firma un JWT HS256 sin expiración con el rol incluido', async () => {
    const service = buildService({
      id: 7,
      username: 'admin@prueba.local',
      password: 'Admin123!',
      role: Role.admin,
    });

    const { accessToken } = await service.login(
      'admin@prueba.local',
      'Admin123!',
      'secret',
    );

    const payload = decode(accessToken) as Record<string, unknown>;
    expect(payload.username).toBe('admin@prueba.local');
    expect(payload.role).toBe(Role.admin);
    expect(payload.exp).toBeUndefined();
  });
});
