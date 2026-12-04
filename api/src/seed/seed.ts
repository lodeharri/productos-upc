import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { runCatalogImport } from '../catalog-import/catalog-import.runner';

async function main() {
  const prisma = new PrismaClient();
  const csvPath =
    process.env.CSV_PATH ?? resolve(process.cwd(), '..', 'data', 'productos.csv');

  try {
    const report = await runCatalogImport(prisma, csvPath);
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
