# Feature: security good practices refactor (productos-upc)

Branch: `refactor/good-practices` from `main` (`0cc76fd`). Delivery: commits and push to the branch — **no merge to `main`** (user instruction). Test runner: `pnpm --dir api test`, `pnpm --dir api build`, `pnpm --dir web build`.

## Specs

- **S1 — Branch and scope.** Work starts on a new branch from `main`; the PDF contract is intentionally broken for this branch and security is prioritized. Changes are committed and pushed to the branch, never merged into `main`.
- **S2 — POST login.** Authentication uses `POST /auth/login` with a JSON body `{ "username": "...", "password": "..." }`. Credentials never travel in the URL. Invalid credentials return a generic `401 Credenciales inválidas` (no user-exists vs wrong-password distinction). Login and refresh are rate limited.
- **S3 — Secret only in backend.** The HMAC secret lives only in the API environment. The frontend no longer sends `X-Jwt-Secret` nor exposes `NEXT_PUBLIC_JWT_SECRET`. Access tokens are short lived; refresh tokens rotate and can be revoked server-side; logout revokes the current refresh token. Access token lifetime ~15 min, refresh ~7 days.
- **S4 — Secure session transport.** Tokens are delivered as `HttpOnly` cookies (`SameSite=Lax`, `Secure` in production). The browser talks to the API same-origin through a Next.js `/api/*` proxy. No token is stored in `localStorage` or exposed to JavaScript.
- **S5 — Hashed passwords.** Passwords are stored only as salted hashes from a slow KDF. No endpoint or support flow can read a plaintext password. Seed stores hashes for `admin@prueba.local` / `Admin123!` and `manager@prueba.local` / `Manager123!`.
- **S6 — CORS allowlist.** CORS uses an explicit origin allowlist with credentials; no wildcard origin.
- **S7 — DELETE product.** Product deletion uses `DELETE /products/:id` (admin) and the frontend calls it with the session cookie. `GET /products/:id/delete` is removed.
- **S8 — Protected load.** `POST /load` requires an authenticated admin session.
- **S9 — No versioned env files.** `.env`, `api/.env` and `web/.env` are not tracked; only `.env.example` files are versioned.
- **S10 — Tests and docs.** Automated tests and the README/`ia/` documentation reflect the implemented behavior.
- **S11 — Preserved functionality.** Product CRUD, pagination, filters, review view, empty state and UTC dates keep working.

## Tasks

| ID | Specs | Status | Evidence |
|----|-------|--------|----------|
| T1 | S3, S4 | done | `RefreshToken` model + `20261205000000_add_refresh_tokens`; `prisma generate` OK |
| T2 | S5 | done | `scrypt` password module + hashed seed + `20261205000100_hash_seed_passwords` |
| T3 | S2, S3, S4 | done | Auth service/controller/DTO/module/guard + rate limiter |
| T4 | S3, S6 | done | CORS allowlist/credentials in `main.ts`; safe exception filter |
| T5 | S7, S8 | done | `DELETE /products/:id`; `POST /load` admin-only |
| T6 | S2, S4 | done | Next `/api/[...path]` proxy + cookie session client/pages |
| T7 | S9 | done | `.env` files untracked/ignored; Docker env updated |
| T8 | S10 | done | API 34 tests / 7 suites; API + web builds OK |
| T9 | S10 | done | README + `ia/README.md` updated |

## Log

- **L1 (user, verbatim):** "vamos a hacer algunas mejoras en el repo productos-upc, este tiene algunas malas practicas indicadas por el reto en el pdf pero vamos a mejorarlo en una rama aparte, para esto usa la Session summary: obs-1916b62ed8f82d30, primero dime si comprendes todo o plantea las dudas que tengas para la implementacion"
- **L2 (user, verbatim):** "Vamos a partir de la rama main, peero el contrato se rompera para la rama nueva y priorizaaremos las buenas practicas"
- **L3 (user, verbatim):** "Cuando este todo no haces merge a la rama ni commit, ve con la A la recomendada"
- **L4 (decision):** Session scheme A: same-origin Next `/api/*` proxy + `HttpOnly` cookies (access + rotating refresh). No commits or merges.
- **L5 (verification):** API build OK; 34 tests / 7 suites pass; web build OK; `docker compose config` OK; `docker compose up -d --build` healthy. Runtime through the Next proxy: login `200` with `HttpOnly` access + refresh cookies; `me`/`products` `200`; generic `401` for wrong password and unknown user; old `GET` login/delete `404`; no-token `401`; admin `/load` `201`; manager delete/review `403`; create `201` + `DELETE` `200` + subsequent `GET` `404`; refresh `200` (old token revoked, new issued); logout clears cookies and `me` becomes `401`; CORS denies unknown origin and allows `http://localhost:3001`; 11th failed login `429`; DB passwords start with `scrypt$`; `Secure` flag appears when `x-forwarded-proto: https`.
- **L6 (user, verbatim):** "Perfecto, sube estos cambios a la rama sin merge, haz comentarios estandares como venian, y al repo que esta en lodeharri"
- **L7 (decision):** Commit with Conventional Commits (no AI attribution) and push `refactor/good-practices` to `origin`; never merge into `main`.
