import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateProductDto } from './create-product.dto';

async function validatePayload(payload: Record<string, unknown>) {
  const dto = plainToInstance(CreateProductDto, payload);
  const errors = await validate(dto);
  return errors.map((error) => error.property);
}

describe('CreateProductDto', () => {
  it('rechaza los campos obligatorios faltantes', async () => {
    const errors = await validatePayload({});
    expect(errors).toEqual(
      expect.arrayContaining(['upcCode', 'categoryCode', 'subCategoryCode']),
    );
  });

  it('rechaza un UPC que no tenga 12 dígitos', async () => {
    const errors = await validatePayload({
      upcCode: '123',
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-AGU',
    });
    expect(errors).toContain('upcCode');
  });

  it('acepta un payload válido', async () => {
    const errors = await validatePayload({
      upcCode: '123456789012',
      upcDescription: 'Producto de prueba',
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-AGU',
      dateAdded: '2026-01-15T14:30:00Z',
      updatedDate: '2026-01-15T14:30:00Z',
    });
    expect(errors).toHaveLength(0);
  });
});
