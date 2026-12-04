import type { Metadata } from 'next';
import { SessionProvider } from '../lib/session';
import './globals.css';

export const metadata: Metadata = {
  title: 'Catálogo de Productos UPC',
  description: 'Prueba técnica full-stack: NestJS, Next.js y PostgreSQL.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
