import { existsSync } from 'node:fs';
import { resolveCatalogCsvPath } from './catalog-import.path';

describe('resolveCatalogCsvPath', () => {
  const original = process.env.CSV_PATH;

  afterEach(() => {
    if (original === undefined) delete process.env.CSV_PATH;
    else process.env.CSV_PATH = original;
  });

  it('resuelve data/productos.csv dentro del repositorio', () => {
    delete process.env.CSV_PATH;

    const csvPath = resolveCatalogCsvPath();

    expect(existsSync(csvPath)).toBe(true);
    expect(csvPath.replace(/\\/g, '/')).toMatch(/\/data\/productos\.csv$/);
  });
});
