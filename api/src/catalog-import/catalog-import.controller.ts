import { Controller, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CatalogImportService } from './catalog-import.service';

@Controller('load')
export class CatalogImportController {
  constructor(private readonly catalogImport: CatalogImportService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  run() {
    return this.catalogImport.run();
  }
}
