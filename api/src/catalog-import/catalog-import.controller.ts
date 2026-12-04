import { Controller, Post } from '@nestjs/common';
import { CatalogImportService } from './catalog-import.service';

@Controller('load')
export class CatalogImportController {
  constructor(private readonly catalogImport: CatalogImportService) {}

  @Post()
  run() {
    return this.catalogImport.run();
  }
}
