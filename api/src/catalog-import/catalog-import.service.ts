import { Injectable } from '@nestjs/common';
import { resolve } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import { runCatalogImport } from './catalog-import.runner';

@Injectable()
export class CatalogImportService {
  constructor(private readonly prisma: PrismaService) {}

  run() {
    const csvPath =
      process.env.CSV_PATH ?? resolve(process.cwd(), '..', 'data', 'productos.csv');
    return runCatalogImport(this.prisma, csvPath);
  }
}
