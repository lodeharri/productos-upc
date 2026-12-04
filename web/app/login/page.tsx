'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiError, login } from '../../lib/api';
import { useSession } from '../../lib/session';

const DEMO = {
  admin: { username: 'admin@prueba.local', password: 'Admin123!' },
  manager: { username: 'manager@prueba.local', password: 'Manager123!' },
};

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, signIn } = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace('/products');
    }
  }, [loading, user, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const token = await login(username.trim(), password);
      signIn(token);
      router.replace('/products');
    } catch (cause) {
      if (cause instanceof ApiError) {
        setError(
          cause.detail ? `${cause.message} (${cause.detail})` : cause.message,
        );
      } else {
        setError('No se pudo conectar con la API');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-heading">
          <span className="eyebrow">Catálogo de Productos UPC</span>
          <h1>Iniciar sesión</h1>
          <p className="muted">
            Usa una de las cuentas de prueba para entrar al catálogo.
          </p>
        </div>

        <div className="demo-buttons">
          <button
            type="button"
            className="button small"
            onClick={() => {
              setUsername(DEMO.admin.username);
              setPassword(DEMO.admin.password);
            }}
          >
            Usar admin
          </button>
          <button
            type="button"
            className="button small"
            onClick={() => {
              setUsername(DEMO.manager.username);
              setPassword(DEMO.manager.password);
            }}
          >
            Usar manager
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form">
          <label className="field">
            <span>Usuario</span>
            <input
              type="email"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="admin@prueba.local"
              required
            />
          </label>

          <label className="field">
            <span>Contraseña</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
            />
          </label>

          {error ? <p className="alert error">{error}</p> : null}

          <button
            type="submit"
            className="button primary wide"
            disabled={submitting}
          >
            {submitting ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <p className="hint">
          <code>admin@prueba.local</code> / <code>Admin123!</code>
          <br />
          <code>manager@prueba.local</code> / <code>Manager123!</code>
        </p>
      </section>
    </main>
  );
}
