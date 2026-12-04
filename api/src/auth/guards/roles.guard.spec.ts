import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';

function contextFor(role: Role): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user: { role } }),
    }),
  } as unknown as ExecutionContext;
}

function guardWithRoles(roles: Role[]) {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(roles),
  } as unknown as Reflector;

  return new RolesGuard(reflector);
}

describe('RolesGuard', () => {
  it('permite al admin una ruta de admin', () => {
    expect(
      guardWithRoles([Role.admin]).canActivate(contextFor(Role.admin)),
    ).toBe(true);
  });

  it('bloquea al manager en una ruta de admin', () => {
    expect(() =>
      guardWithRoles([Role.admin]).canActivate(contextFor(Role.manager)),
    ).toThrow(ForbiddenException);
  });

  it('permite cualquier rol cuando la ruta no exige rol', () => {
    expect(
      guardWithRoles([]).canActivate(contextFor(Role.manager)),
    ).toBe(true);
  });
});
