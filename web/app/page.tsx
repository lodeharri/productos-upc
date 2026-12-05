'use client';

import { useEffect, useState } from 'react';
import { Button } from '../components/ui';
import { useSession } from '../lib/session';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

type Health = {
  status: string;
  database: string;
  timestamp: string;
};

export default function HomePage() {
  const { user, loading: sessionLoading } = useSession();
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<Health>;
      })
      .then(setHealth)
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Error desconocido'),
      );
  }, []);

  return (
    <main className="page">
      <section className="hero">
        <span className="eyebrow">Prueba técnica · Full-stack</span>
        <h1>Catálogo de Productos UPC</h1>
        <p className="lead">
          NestJS + Next.js + PostgreSQL. Carga inicial del CSV, CRUD de productos
          y autenticación con roles.
        </p>

        <div className="actions">
          {sessionLoading ? null : user ? (
            <Button href="/products">Ver catálogo</Button>
          ) : (
            <Button href="/login" variant="primary">
              Iniciar sesión
            </Button>
          )}
        </div>
      </section>

      <section className="grid">
        <article className="card">
          <h2>Stack</h2>
          <ul>
            <li>API: NestJS + Prisma</li>
            <li>Front: Next.js (App Router)</li>
            <li>DB: PostgreSQL 16</li>
            <li>Auth: JWT HS256</li>
          </ul>
        </article>

        <article className="card">
          <h2>Estado del API</h2>
          {health ? (
            <p className="ok">
              API <strong>{health.status}</strong> · DB{' '}
              <strong>{health.database}</strong>
            </p>
          ) : error ? (
            <p className="error">Sin conexión: {error}</p>
          ) : (
            <p className="muted">Comprobando…</p>
          )}
          <p className="muted small">
            {API_URL}/health
          </p>
        </article>

        <article className="card">
          <h2>Carga inicial</h2>
          <p>
            120 filas del CSV, 116 activas y 4 en revisión. La carga es
            idempotente: ejecutarla de nuevo no duplica.
          </p>
        </article>

        <article className="card">
          <h2>Credenciales</h2>
          <p>
            <code>admin@prueba.local</code> / <code>Admin123!</code>
          </p>
          <p>
            <code>manager@prueba.local</code> / <code>Manager123!</code>
          </p>
        </article>
      </section>
    </main>
  );
}
