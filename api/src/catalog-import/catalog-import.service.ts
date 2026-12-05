import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { resolveCatalogCsvPath } from './catalog-import.path';
import { runCatalogImport } from './catalog-import.runner';

@Injectable()
export class CatalogImportService {
  constructor(private readonly prisma: PrismaService) {}

  run() {
    return runCatalogImport(this.prisma, resolveCatalogCsvPath());
  }
}
