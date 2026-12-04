# Catálogo de Productos UPC

Prueba técnica full-stack: cargar un catálogo desde `data/productos.csv`, exponerlo con una API y administrarlo desde un Front autenticado.

**Stack obligatorio:** NestJS (API) · Next.js/React (Front) · PostgreSQL 16.

**Repositorio:** https://github.com/lodeharri/productos-upc

## Funcionalidad implementada

- [x] HU-01 · Catálogo en Categoría → Subcategoría → Producto y carga idempotente del CSV.
- [x] HU-02 · CRUD de productos (API + Front), validaciones, detalle y confirmación de borrado.
- [x] HU-03 · Login con JWT HS256, `X-Jwt-Secret`, token en `localStorage` y logout.
- [x] HU-04 · Manager solo consulta; permisos aplicados en la API (403) y UI sin acciones.
- [x] HU-E1 · Tests Jest de campos obligatorios, UPC único, login y roles.
- [x] HU-E2 · `GET /health` con estado de API y base de datos; usado por el healthcheck de Docker.
- [x] HU-E3 · Selección dependiente Categoría → Subcategoría en el formulario.

---

## Inicio rápido (Docker)

Requisitos: Docker Engine + Compose v2. No hace falta Node instalado.

```bash
docker compose up --build
```

Esto levanta:

| Servicio | URL | Notas |
|---|---|---|
| Front | http://localhost:3001 | Next.js |
| API | http://localhost:3000 | NestJS |
| PostgreSQL | localhost:5432 | usuario `prueba`, base `productos_upc` |
| Adminer (opcional) | http://localhost:8081 | `docker compose --profile tools up -d` |

Al arrancar, la API aplica las migraciones y ejecuta la carga inicial del CSV de forma automática e idempotente.

### Credenciales

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin (CRUD) |
| `manager@prueba.local` | `Manager123!` | manager (solo GET) |

Ejemplo de login (el `X-Jwt-Secret` lo envía el Front; en local es el de `.env`):

```bash
curl -H "X-Jwt-Secret: dev-jwt-secret-change-me" \
  "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!"
```

---

## Inicio local (sin Docker para API/Front)

```bash
# 1. Base de datos
docker compose up -d db

# 2. API
cd api
pnpm install
pnpm prisma migrate deploy   # aplica las migraciones versionadas
pnpm seed
pnpm start:dev               # http://localhost:3000

# 3. Front (otra terminal)
cd web
pnpm install
pnpm dev                # http://localhost:3001
```

> Node 22 LTS (ver `.nvmrc`). Con `nvm`: `nvm use`.
>
> El índice único parcial de UPC se crea con SQL en la migración inicial porque Prisma no lo modela en el schema. Por eso el flujo normal es `migrate deploy`; si cambias el schema, revisa que una nueva migración no elimine ese índice.

### Carga inicial

```bash
cd api
pnpm seed
# o, con la API levantada (endpoint sin token, permitido por el enunciado):
curl -X POST http://localhost:3000/load
```

La carga es idempotente: se puede ejecutar varias veces sin duplicar productos. Devuelve un resumen con filas leídas, activas, en revisión, categorías y subcategorías.

---

## Pruebas

```bash
cd api
pnpm test
```

Cubren: campos obligatorios (`upcCode`, `categoryCode`, `subCategoryCode`), UPC único, login (usuario/contraseña/secreto) y permisos por rol. **15 tests, 4 suites.**

También se verificó el contrato completo con la API levantada: 401 sin token, 403 para manager en mutaciones, 400 de validación, 404 de producto inexistente, 409 de UPC duplicado y 201/200 en creación/edición.

---

## Estructura

```
.
├── api/                 # NestJS + Prisma
│   ├── prisma/          # schema, migraciones y seed
│   └── src/
│       ├── catalog-import/   # lectura, normalización y persistencia del CSV
│       ├── health/
│       └── ...
├── web/                 # Next.js (App Router)
├── data/productos.csv   # fuente oficial del negocio
├── ia/                  # documentación obligatoria del uso de IA
├── odd/                 # seguimiento de tareas y decisiones
└── docker-compose.yml
```

---

## Decisiones y supuestos

### Carga del CSV: se conservan todas las filas

El CSV trae **120 filas** con anomalías deliberadas. La decisión es **no perder ningún registro**:

- Todas las filas se guardan en `Product`, con `status` (`ACTIVE` / `NEEDS_REVIEW`), `sourceLine` (idempotencia) y `rawData` (fila original).
- Solo los `ACTIVE` se exponen por la API. Los `NEEDS_REVIEW` se conservan para revisión y se reportan en la carga.
- Un **índice único parcial** (`WHERE status = 'ACTIVE'`) garantiza que el catálogo visible tenga UPC único sin impedir conservar duplicados en revisión.

Resultado de la carga: **120 filas → 116 activas + 4 en revisión**; 5 categorías, 17 subcategorías.

Normalizaciones aplicadas (documentadas, no silenciosas):

| Caso | Decisión |
|---|---|
| Espacios en UPC / campos | `trim` |
| UPC de 11 dígitos | relleno a 12 con `0` a la izquierda |
| Colisión al rellenar | el UPC original gana; el rellenado pasa a `NEEDS_REVIEW` (`padding_collision`) |
| Notación científica (`4.24E+11`) | se convierte a entero (`424000000000`) |
| Letra `O` en UPC | se interpreta como `0` (supuesto) |
| Fila con coma sin comillas | se repara uniendo la descripción (`fila_desplazada`) |
| Fecha `dd/MM/yyyy HH:mm` | se normaliza a ISO 8601 UTC |
| Categoría vacía o inconsistente | se deriva del prefijo de la subcategoría |
| Subcategoría vacía | fila `NEEDS_REVIEW` (no se puede clasificar) |
| Descripción vacía | se conserva como advertencia; la fila puede editarse |
| UPC duplicado | se conserva uno activo y el resto en revisión |

### UPC numérico

Se guarda como `BIGINT` (como pide el enunciado) y se expone como string de 12 dígitos, preservando el cero inicial en la respuesta.

### ORM

Se eligió **Prisma** por migraciones reproducibles y seed idempotente con `upsert`. El diseño físico queda versionado en `api/prisma/migrations`.

### Docker

- `docker compose up --build` levanta DB + API + Front.
- La API aplica migraciones y ejecuta el seed al iniciar (idempotente).
- El Front se construye con `output: 'standalone'`.
- `GET /health` se usa como healthcheck del servicio `api`.

### Borrado vía `GET`

El enunciado define el borrado como `GET /products/:id/delete`. Un navegador **no permite enviar body en un GET**, así que el Front manda el token en `Authorization: Bearer` para ese caso. El guard de la API acepta header o body, de modo que el contrato se cumple sin romper la plataforma web. Está documentado como adaptación necesaria.

### Re-ejecutar la carga

La carga se ejecuta al iniciar el contenedor de la API y también con `pnpm seed` o `POST /load`. Como el CSV es la fuente oficial, volver a ejecutarla restaura los registros del archivo; es idempotente y no duplica.

---

## Malas prácticas que exige el enunciado (y cómo se resolverían)

El PDF pide un esquema de autenticación **deliberadamente inseguro**. Se implementa tal cual para cumplir los criterios, pero se documenta la desviación y su mitigación real:

| Requisito del PDF | Riesgo | Cómo se haría bien |
|---|---|---|
| Login por `GET` con usuario y contraseña en la URL | Credenciales en logs, proxies e historial | `POST` con body, HTTPS obligatorio, rate limiting |
| El Front envía `X-Jwt-Secret` | El secreto HMAC queda en el navegador; cualquiera puede firmar tokens | Secreto solo en el servidor; el cliente nunca firma |
| JWT sin expiración | Token robado válido para siempre | Access token corto + refresh token rotativo y revocación |
| Token en el body en POST/PUT/DELETE | Aparece en logs y analytics | `Authorization: Bearer` en todas las peticiones |
| Contraseñas legibles en la DB | Un dump compromete todas las cuentas | Hash lento con Argon2/bcrypt + sal |
| CORS abierto + token en `localStorage` | XSS puede robar la sesión | Cookies `HttpOnly`/`Secure` + CSP estricta |
| `POST /load` sin token | Cualquiera puede reejecutar la carga | Endpoint deshabilitado en producción o protegido por rol/admin |

---

## Endpoints

| Método | Ruta | Estado |
|---|---|---|
| `GET` | `/health` | Implementado |
| `POST` | `/load` | Implementado (sin token) |
| `GET` | `/auth/login` | Implementado |
| `GET` | `/products`, `/products/:id` | Implementado (admin y manager) |
| `POST` | `/products` | Implementado (solo admin) |
| `PUT/PATCH` | `/products/:id` | Implementado (solo admin) |
| `GET` | `/products/:id/delete` | Implementado (solo admin) |
| `GET` | `/categories` | Implementado (admin y manager) |
| `GET` | `/categories/:categoryCode/subcategories` | Implementado (admin y manager) |

---

## Uso de IA

Toda la documentación está en [`ia/`](./ia/): herramientas, prompts, planes y qué se aceptó, modificó o descartó.
