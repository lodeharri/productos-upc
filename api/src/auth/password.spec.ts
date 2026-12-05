import { hashPassword, verifyPassword } from './password';

describe('password hashing', () => {
  it('no guarda la contraseña en texto plano y verifica el hash', async () => {
    const hash = await hashPassword('Admin123!');

    expect(hash).not.toContain('Admin123!');
    expect(hash.startsWith('scrypt$')).toBe(true);
    await expect(verifyPassword('Admin123!', hash)).resolves.toBe(true);
  });

  it('rechaza una contraseña incorrecta', async () => {
    const hash = await hashPassword('Admin123!');
    await expect(verifyPassword('Manager123!', hash)).resolves.toBe(false);
  });

  it('rechaza un hash con formato inválido', async () => {
    await expect(verifyPassword('Admin123!', 'plaintext')).resolves.toBe(
      false,
    );
  });

  it('genera hashes distintos para la misma contraseña', async () => {
    const first = await hashPassword('Admin123!');
    const second = await hashPassword('Admin123!');
    expect(first).not.toBe(second);
  });
});
