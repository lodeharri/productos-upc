import { CreateProductDto } from './create-product.dto';

// En la edición se mantienen obligatorios upcCode, categoryCode y subCategoryCode.
export class UpdateProductDto extends CreateProductDto {}
