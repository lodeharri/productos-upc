'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '../lib/session';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useSession();
  const router = useRouter();

  function handleLogout() {
    signOut();
    router.replace('/login');
  }

  return (
    <div className="shell">
      <header className="topbar">
        <Link href="/products" className="brand">
          <span className="brand-mark">UPC</span>
          <span>Catálogo</span>
        </Link>

        <nav className="topbar-actions">
          <Link className="link" href="/products">
            Productos
          </Link>
          {user ? (
            <>
              <span className={`role role-${user.role}`}>{user.role}</span>
              <span className="user">{user.username}</span>
              <button className="button small" onClick={handleLogout}>
                Cerrar sesión
              </button>
            </>
          ) : null}
        </nav>
      </header>

      <main className="content">{children}</main>
    </div>
  );
}
