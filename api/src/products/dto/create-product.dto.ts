import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

const UPC = /^\d{12}$/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

export class CreateProductDto {
  @IsString()
  @Matches(UPC, { message: 'upcCode debe ser un número de 12 dígitos' })
  upcCode!: string;

  @IsOptional()
  @IsString()
  upcDescription?: string;

  @IsString()
  @IsNotEmpty({ message: 'categoryCode es obligatorio' })
  categoryCode!: string;

  @IsString()
  @IsNotEmpty({ message: 'subCategoryCode es obligatorio' })
  subCategoryCode!: string;

  @IsOptional()
  @Matches(ISO_UTC, {
    message: 'dateAdded debe estar en formato UTC ISO 8601',
  })
  dateAdded?: string;

  @IsOptional()
  @Matches(ISO_UTC, {
    message: 'updatedDate debe estar en formato UTC ISO 8601',
  })
  updatedDate?: string;

  @IsOptional()
  @IsString()
  addedBy?: string;

  @IsOptional()
  @IsString()
  modifiedBy?: string;
}
