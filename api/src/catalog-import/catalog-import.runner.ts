import { Prisma, PrismaClient, ProductStatus, Role } from '@prisma/client';
import { hashPassword } from '../auth/password';
import { readCatalogCsv } from './catalog-import.logic';

export interface ImportResult {
  totalRows: number;
  active: number;
  needsReview: number;
  categories: number;
  subCategories: number;
  warnings: Record<string, number>;
  duplicates: unknown[];
  needsReviewRows: unknown[];
  inserted: number;
  updated: number;
}

export async function runCatalogImport(
  prisma: PrismaClient,
  csvPath: string,
): Promise<ImportResult> {
  const plan = readCatalogCsv(csvPath);

  const existing = await prisma.product.findMany({
    where: { sourceLine: { not: null } },
    select: { sourceLine: true },
  });
  const existingLines = new Set(
    existing.map((product) => product.sourceLine).filter((line) => line !== null),
  );

  let inserted = 0;
  let updated = 0;
  for (const row of plan.rows) {
    if (existingLines.has(row.sourceLine)) updated += 1;
    else inserted += 1;
  }

  await prisma.$transaction(
    async (tx) => {
      for (const code of plan.categories) {
        await tx.category.upsert({
          where: { code },
          update: {},
          create: { code },
        });
      }

      const categories = await tx.category.findMany({
        where: { code: { in: plan.categories } },
      });
      const categoryIds = new Map(categories.map((item) => [item.code, item.id]));

      for (const subCategory of plan.subCategories) {
        const categoryId = categoryIds.get(subCategory.categoryCode);
        if (!categoryId) continue;
        await tx.subCategory.upsert({
          where: { code: subCategory.code },
          update: { categoryId },
          create: { code: subCategory.code, categoryId },
        });
      }

      const subCategories = await tx.subCategory.findMany({
        where: { code: { in: plan.subCategories.map((item) => item.code) } },
      });
      const subCategoryIds = new Map(
        subCategories.map((item) => [item.code, item.id]),
      );

      // Libera el índice único parcial de UPC antes de volver a marcar los activos.
      await tx.product.updateMany({
        where: { sourceLine: { not: null } },
        data: { status: ProductStatus.NEEDS_REVIEW },
      });

      for (const row of plan.rows) {
        const data = {
          sourceId: row.sourceId,
          upcCode: row.upcCode ? BigInt(row.upcCode) : null,
          upcDescription: row.upcDescription,
          subCategoryId: row.subCategoryCode
            ? (subCategoryIds.get(row.subCategoryCode) ?? null)
            : null,
          dateAdded: row.dateAdded,
          updatedDate: row.updatedDate,
          addedBy: row.addedBy,
          modifiedBy: row.modifiedBy,
          status:
            row.status === 'ACTIVE'
              ? ProductStatus.ACTIVE
              : ProductStatus.NEEDS_REVIEW,
          warnings: row.warnings as Prisma.InputJsonValue,
          rawData: row.rawData as Prisma.InputJsonValue,
        };

        await tx.product.upsert({
          where: { sourceLine: row.sourceLine },
          update: data,
          create: { sourceLine: row.sourceLine, ...data },
        });
      }

      const users = [
        {
          username: 'admin@prueba.local',
          password: 'Admin123!',
          role: Role.admin,
        },
        {
          username: 'manager@prueba.local',
          password: 'Manager123!',
          role: Role.manager,
        },
      ];

      for (const user of users) {
        // The password is written only on creation: re-running the import
        // must not overwrite a password changed later.
        const hashedPassword = await hashPassword(user.password);
        await tx.user.upsert({
          where: { username: user.username },
          update: { role: user.role },
          create: { ...user, password: hashedPassword },
        });
      }

      await tx.importRun.create({
        data: {
          totalRows: plan.report.totalRows,
          inserted,
          updated,
          active: plan.report.active,
          needsReview: plan.report.needsReview,
          finishedAt: new Date(),
          report: plan.report as unknown as Prisma.InputJsonValue,
        },
      });
    },
    { timeout: 60_000 },
  );

  return {
    ...plan.report,
    inserted,
    updated,
  };
}
