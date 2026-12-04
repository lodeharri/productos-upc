import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const categories = await this.prisma.category.findMany({
      orderBy: { code: 'asc' },
      select: { code: true },
    });
    return categories;
  }

  async findSubCategories(categoryCode: string) {
    const code = categoryCode.trim().toUpperCase();
    const category = await this.prisma.category.findUnique({
      where: { code },
      include: {
        subCategories: {
          orderBy: { code: 'asc' },
          select: { code: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`La categoría ${categoryCode} no existe`);
    }

    return category.subCategories.map((subCategory) => ({
      code: subCategory.code,
      categoryCode: category.code,
    }));
  }
}
