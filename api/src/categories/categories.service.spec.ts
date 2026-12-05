import { NotFoundException } from '@nestjs/common';
import { CategoriesService } from './categories.service';

function buildService(overrides: Record<string, unknown> = {}) {
  const prisma = {
    category: {
      findMany: jest
        .fn()
        .mockResolvedValue([{ code: 'BEB' }, { code: 'LAC' }]),
      findUnique: jest.fn().mockResolvedValue(null),
    },
    ...overrides,
  } as never;

  return { service: new CategoriesService(prisma), prisma };
}

describe('CategoriesService', () => {
  it('lista las categorías de solo lectura', async () => {
    const { service, prisma } = buildService();

    const result = await service.findAll();

    expect(result).toEqual([{ code: 'BEB' }, { code: 'LAC' }]);
    expect((prisma as any).category.findMany).toHaveBeenCalledWith({
      orderBy: { code: 'asc' },
      select: { code: true },
    });
  });

  it('lista las subcategorías de una categoría', async () => {
    const { service, prisma } = buildService();
    (prisma as any).category.findUnique.mockResolvedValue({
      code: 'BEB',
      subCategories: [{ code: 'BEB-AGU' }, { code: 'BEB-ENE' }],
    });

    const result = await service.findSubCategories('beb');

    expect(result).toEqual([
      { code: 'BEB-AGU', categoryCode: 'BEB' },
      { code: 'BEB-ENE', categoryCode: 'BEB' },
    ]);
    expect(
      (prisma as any).category.findUnique.mock.calls[0][0].where.code,
    ).toBe('BEB');
  });

  it('devuelve 404 si la categoría no existe', async () => {
    const { service } = buildService();

    await expect(service.findSubCategories('XXX')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
