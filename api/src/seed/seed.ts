import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { resolveCatalogCsvPath } from '../catalog-import/catalog-import.path';
import { runCatalogImport } from '../catalog-import/catalog-import.runner';

async function main() {
  const prisma = new PrismaClient();

  try {
    if (process.env.SEED_IF_EMPTY === 'true') {
      const productCount = await prisma.product.count();
      if (productCount > 0) {
        // En Docker solo se siembra la primera vez; así las ediciones y
        // borrados manuales sobreviven a un reinicio del contenedor.
        // `pnpm seed` y POST /load siguen reimportando explícitamente.
        // eslint-disable-next-line no-console
        console.log(
          JSON.stringify(
            { skipped: true, reason: 'La base ya tiene productos' },
            null,
            2,
          ),
        );
        return;
      }
    }

    const csvPath = resolveCatalogCsvPath();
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
