import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Resuelve la ruta del CSV sin depender del cwd.
 *
 * - `CSV_PATH` tiene prioridad (Docker lo usa para `/data/productos.csv`).
 * - Por defecto se parte de la ubicación del archivo compilado/fuente:
 *   `api/src|catalog-import` o `api/dist/catalog-import` → `../../../data`.
 *   En Docker `api/dist/catalog-import` → `/data/productos.csv`.
 * Así nunca se busca fuera del repo por accidente.
 */
export function resolveCatalogCsvPath(): string {
  const configured = process.env.CSV_PATH;
  const csvPath = configured
    ? resolve(configured)
    : resolve(__dirname, '..', '..', '..', 'data', 'productos.csv');

  if (!existsSync(csvPath)) {
    throw new Error(
      `No se encontró productos.csv en ${csvPath}. ` +
        'Define CSV_PATH o asegura data/productos.csv en el repositorio.',
    );
  }

  return csvPath;
}
