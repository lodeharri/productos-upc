'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '../lib/session';
import { Badge, Button } from './ui';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useSession();
  const router = useRouter();

  async function handleLogout() {
    await signOut();
    router.replace('/login');
  }

  return (
    <div className="shell">
      <header className="topbar">
        <Link href="/products" className="brand" prefetch={false}>
          <span className="brand-mark">UPC</span>
          <span>Catálogo</span>
        </Link>

        <nav className="topbar-actions">
          <Link className="link" href="/products" prefetch={false}>
            Productos
          </Link>
          {user ? (
            <>
              <Badge tone={user.role}>{user.role}</Badge>
              <span className="user">{user.username}</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void handleLogout()}
              >
                Cerrar sesión
              </Button>
            </>
          ) : null}
        </nav>
      </header>

      <main className="content">{children}</main>
    </div>
  );
}
