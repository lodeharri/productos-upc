import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProductStatus } from '@prisma/client';
import { JwtPayload } from '../auth/jwt.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

const productInclude = {
  subCategory: {
    include: {
      category: true,
    },
  },
} as const;

type ProductWithRelations = {
  id: number;
  upcCode: bigint | null;
  upcDescription: string;
  dateAdded: Date | null;
  updatedDate: Date | null;
  addedBy: string;
  modifiedBy: string;
  status: ProductStatus;
  subCategory: {
    code: string;
    category: { code: string };
  } | null;
};

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const products = await this.prisma.product.findMany({
      where: { status: ProductStatus.ACTIVE },
      include: productInclude,
      orderBy: { id: 'asc' },
    });
    return products.map((product) => this.toResponse(product));
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findFirst({
      where: { id, status: ProductStatus.ACTIVE },
      include: productInclude,
    });

    if (!product) {
      throw new NotFoundException(`El producto con id ${id} no existe`);
    }

    return this.toResponse(product);
  }

  async create(dto: CreateProductDto, user: JwtPayload) {
    const subCategory = await this.resolveClassification(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    await this.ensureUniqueUpc(dto.upcCode);

    const now = new Date();
    const product = await this.prisma.product.create({
      data: {
        sourceLine: null,
        sourceId: null,
        upcCode: BigInt(dto.upcCode),
        upcDescription: (dto.upcDescription ?? '').trim(),
        subCategoryId: subCategory.id,
        dateAdded: dto.dateAdded ? new Date(dto.dateAdded) : now,
        updatedDate: dto.updatedDate ? new Date(dto.updatedDate) : now,
        addedBy: (dto.addedBy ?? '').trim() || user.username,
        modifiedBy: (dto.modifiedBy ?? '').trim() || user.username,
        status: ProductStatus.ACTIVE,
        warnings: [],
        rawData: undefined,
      },
      include: productInclude,
    });

    return this.toResponse(product);
  }

  async update(id: number, dto: UpdateProductDto, user: JwtPayload) {
    const current = await this.prisma.product.findFirst({
      where: { id, status: ProductStatus.ACTIVE },
    });

    if (!current) {
      throw new NotFoundException(`El producto con id ${id} no existe`);
    }

    const subCategory = await this.resolveClassification(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    await this.ensureUniqueUpc(dto.upcCode, id);

    const product = await this.prisma.product.update({
      where: { id },
      data: {
        upcCode: BigInt(dto.upcCode),
        upcDescription:
          dto.upcDescription !== undefined
            ? dto.upcDescription.trim()
            : current.upcDescription,
        subCategoryId: subCategory.id,
        dateAdded: dto.dateAdded ? new Date(dto.dateAdded) : current.dateAdded,
        updatedDate: dto.updatedDate
          ? new Date(dto.updatedDate)
          : new Date(),
        addedBy: (dto.addedBy ?? '').trim() || current.addedBy,
        modifiedBy: (dto.modifiedBy ?? '').trim() || user.username,
      },
      include: productInclude,
    });

    return this.toResponse(product);
  }

  async remove(id: number) {
    const product = await this.prisma.product.findFirst({
      where: { id, status: ProductStatus.ACTIVE },
    });

    if (!product) {
      throw new NotFoundException(`El producto con id ${id} no existe`);
    }

    await this.prisma.product.delete({ where: { id } });

    return { deleted: true, id };
  }

  private async resolveClassification(
    categoryCode: string,
    subCategoryCode: string,
  ) {
    const category = await this.prisma.category.findUnique({
      where: { code: categoryCode.trim().toUpperCase() },
    });

    if (!category) {
      throw new BadRequestException(
        `La categoría ${categoryCode} no existe`,
      );
    }

    const subCategory = await this.prisma.subCategory.findUnique({
      where: { code: subCategoryCode.trim().toUpperCase() },
    });

    if (!subCategory) {
      throw new BadRequestException(
        `La subcategoría ${subCategoryCode} no existe`,
      );
    }

    if (subCategory.categoryId !== category.id) {
      throw new BadRequestException(
        `La subcategoría ${subCategoryCode} no pertenece a la categoría ${categoryCode}`,
      );
    }

    return subCategory;
  }

  private async ensureUniqueUpc(upcCode: string, excludeId?: number) {
    const existing = await this.prisma.product.findFirst({
      where: {
        upcCode: BigInt(upcCode),
        status: ProductStatus.ACTIVE,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });

    if (existing) {
      throw new ConflictException(
        `El UpcCode ${upcCode} ya existe en el catálogo`,
      );
    }
  }

  private toResponse(product: ProductWithRelations) {
    return {
      id: product.id,
      upcCode: product.upcCode?.toString() ?? null,
      upcDescription: product.upcDescription,
      categoryCode: product.subCategory?.category.code ?? null,
      subCategoryCode: product.subCategory?.code ?? null,
      dateAdded: product.dateAdded?.toISOString() ?? null,
      updatedDate: product.updatedDate?.toISOString() ?? null,
      addedBy: product.addedBy,
      modifiedBy: product.modifiedBy,
      status: product.status,
    };
  }
}
