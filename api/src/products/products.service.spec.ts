import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ProductStatus, Role } from '@prisma/client';
import { ProductsService } from './products.service';

const user = {
  sub: 1,
  username: 'admin@prueba.local',
  role: Role.admin,
};

function buildService(overrides: Record<string, unknown> = {}) {
  const prisma = {
    category: {
      findUnique: jest.fn().mockResolvedValue({ id: 1, code: 'BEB' }),
    },
    subCategory: {
      findUnique: jest.fn().mockResolvedValue({
        id: 10,
        code: 'BEB-AGU',
        categoryId: 1,
      }),
    },
    product: {
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(async (operations: Promise<unknown>[]) =>
      Promise.all(operations),
    ),
    ...overrides,
  } as never;

  return { service: new ProductsService(prisma), prisma };
}

const validPayload = {
  upcCode: '123456789012',
  upcDescription: 'Producto de prueba',
  categoryCode: 'BEB',
  subCategoryCode: 'BEB-AGU',
  dateAdded: '2026-01-15T14:30:00Z',
  updatedDate: '2026-01-15T14:30:00Z',
};

describe('ProductsService', () => {
  it('pagina y filtra por categoría y subcategoría', async () => {
    const { service, prisma } = buildService();
    (prisma as any).product.count.mockResolvedValue(45);
    (prisma as any).product.findMany.mockResolvedValue([
      {
        id: 1,
        upcCode: BigInt('123456789012'),
        upcDescription: 'Producto de prueba',
        dateAdded: new Date('2026-01-15T14:30:00Z'),
        updatedDate: new Date('2026-01-15T14:30:00Z'),
        addedBy: 'admin@prueba.local',
        modifiedBy: 'admin@prueba.local',
        status: ProductStatus.ACTIVE,
        subCategory: { code: 'BEB-AGU', category: { code: 'BEB' } },
      },
    ]);

    const result = await service.findAll({
      page: 2,
      limit: 30,
      categoryCode: 'beb',
      subCategoryCode: 'beb-agu',
    });

    expect(result.meta).toEqual({
      page: 2,
      limit: 30,
      total: 45,
      totalPages: 2,
    });
    expect(result.data).toHaveLength(1);

    const args = (prisma as any).product.findMany.mock.calls[0][0];
    expect(args.skip).toBe(30);
    expect(args.take).toBe(30);
    expect(args.where.subCategory.is.code).toBe('BEB-AGU');
    expect(args.where.subCategory.is.category.is.code).toBe('BEB');
  });

  it('usa página 1 y límite 30 por defecto', async () => {
    const { service, prisma } = buildService();
    (prisma as any).product.count.mockResolvedValue(0);
    (prisma as any).product.findMany.mockResolvedValue([]);

    const result = await service.findAll({});

    expect(result.meta).toEqual({
      page: 1,
      limit: 30,
      total: 0,
      totalPages: 1,
    });
    const args = (prisma as any).product.findMany.mock.calls[0][0];
    expect(args.skip).toBe(0);
    expect(args.take).toBe(30);
  });

  it('filtra por UPC exacto', async () => {
    const { service, prisma } = buildService();
    (prisma as any).product.count.mockResolvedValue(1);
    (prisma as any).product.findMany.mockResolvedValue([]);

    await service.findAll({ upcCode: '123456789012' });

    const args = (prisma as any).product.findMany.mock.calls[0][0];
    expect(args.where.upcCode).toBe(BigInt('123456789012'));
  });

  it('rechaza un UPC duplicado en el catálogo activo', async () => {
    const { service, prisma } = buildService();
    (prisma as any).product.findFirst.mockResolvedValue({ id: 5 });

    await expect(service.create(validPayload, user)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rechaza una subcategoría que no pertenece a la categoría', async () => {
    const { service, prisma } = buildService();
    (prisma as any).subCategory.findUnique.mockResolvedValue({
      id: 20,
      code: 'LAC-LEC',
      categoryId: 2,
    });

    await expect(service.create(validPayload, user)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('crea un producto y expone el UPC como string', async () => {
    const { service, prisma } = buildService();
    const created = {
      id: 1,
      upcCode: BigInt('123456789012'),
      upcDescription: 'Producto de prueba',
      dateAdded: new Date('2026-01-15T14:30:00Z'),
      updatedDate: new Date('2026-01-15T14:30:00Z'),
      addedBy: 'admin@prueba.local',
      modifiedBy: 'admin@prueba.local',
      status: ProductStatus.ACTIVE,
      subCategory: { code: 'BEB-AGU', category: { code: 'BEB' } },
    };
    (prisma as any).product.create.mockResolvedValue(created);

    const result = await service.create(validPayload, user);

    expect(result.upcCode).toBe('123456789012');
    expect(result.categoryCode).toBe('BEB');
    expect(result.subCategoryCode).toBe('BEB-AGU');
  });

  it('devuelve 404 al editar un producto inexistente', async () => {
    const { service } = buildService();
    await expect(service.update(999, validPayload, user)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('devuelve 404 al eliminar un producto inexistente', async () => {
    const { service } = buildService();
    await expect(service.remove(999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
