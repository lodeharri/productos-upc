import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CatalogImportModule } from './catalog-import/catalog-import.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    HealthModule,
    CatalogImportModule,
  ],
})
export class AppModule {}
