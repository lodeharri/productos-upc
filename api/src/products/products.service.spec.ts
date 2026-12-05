import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ProductStatus, Role } from '@prisma/client';
import { ProductsService } from './products.service';

const user = {
  sub: 1,
  username: 'admin@prueba.local',
  role: Role.admin,
};

const managerUser = {
  sub: 2,
  username: 'manager@prueba.local',
  role: Role.manager,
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
      findUnique: jest.fn().mockResolvedValue(null),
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

    const result = await service.findAll(
      {
        page: 2,
        limit: 30,
        categoryCode: 'beb',
        subCategoryCode: 'beb-agu',
      },
      user,
    );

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

    const result = await service.findAll({}, user);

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

    await service.findAll({ upcCode: '123456789012' }, user);

    const args = (prisma as any).product.findMany.mock.calls[0][0];
    expect(args.where.upcCode).toBe(BigInt('123456789012'));
  });

  it('busca por nombre y por prefijo de UPC', async () => {
    const { service, prisma } = buildService();
    (prisma as any).product.count.mockResolvedValue(1);
    (prisma as any).product.findMany.mockResolvedValue([]);

    await service.findAll({ search: '778100' }, user);

    const args = (prisma as any).product.findMany.mock.calls[0][0];
    const conditions = args.where.AND[0].OR;
    expect(conditions).toHaveLength(2);
    expect(conditions[0].upcDescription.contains).toBe('778100');
    expect(conditions[1].upcCode.gte).toBe(BigInt('778100000000'));
    expect(conditions[1].upcCode.lte).toBe(BigInt('778100999999'));
  });

  it('busca solo por nombre cuando no hay dígitos', async () => {
    const { service, prisma } = buildService();
    (prisma as any).product.count.mockResolvedValue(1);
    (prisma as any).product.findMany.mockResolvedValue([]);

    await service.findAll({ search: 'leche' }, user);

    const args = (prisma as any).product.findMany.mock.calls[0][0];
    const conditions = args.where.AND[0].OR;
    expect(conditions).toHaveLength(1);
    expect(conditions[0].upcDescription.contains).toBe('leche');
  });

  it('permite al admin consultar productos en revisión', async () => {
    const { service, prisma } = buildService();
    (prisma as any).product.count.mockResolvedValue(4);
    (prisma as any).product.findMany.mockResolvedValue([]);

    const result = await service.findAll(
      { status: ProductStatus.NEEDS_REVIEW },
      user,
    );

    expect(result.meta.total).toBe(4);
    const args = (prisma as any).product.findMany.mock.calls[0][0];
    expect(args.where.status).toBe(ProductStatus.NEEDS_REVIEW);
  });

  it('bloquea la revisión al manager', async () => {
    const { service } = buildService();
    await expect(
      service.findAll({ status: ProductStatus.NEEDS_REVIEW }, managerUser),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('permite al admin ver un producto en revisión', async () => {
    const { service, prisma } = buildService();
    (prisma as any).product.findUnique.mockResolvedValue({
      id: 5,
      sourceLine: 91,
      upcCode: null,
      upcDescription: '',
      dateAdded: null,
      updatedDate: null,
      addedBy: '',
      modifiedBy: '',
      status: ProductStatus.NEEDS_REVIEW,
      warnings: ['subcategoria_vacia'],
      subCategory: null,
    });

    const result = await service.findOne(5, user);

    expect(result.status).toBe(ProductStatus.NEEDS_REVIEW);
    expect(result.warnings).toEqual(['subcategoria_vacia']);
    expect(result.upcCode).toBeNull();
  });

  it('oculta un producto en revisión al manager', async () => {
    const { service, prisma } = buildService();
    (prisma as any).product.findUnique.mockResolvedValue({
      id: 5,
      status: ProductStatus.NEEDS_REVIEW,
    });

    await expect(service.findOne(5, managerUser)).rejects.toBeInstanceOf(
      NotFoundException,
    );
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
