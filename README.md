# Catálogo de Productos UPC

Prueba técnica full-stack: cargar un catálogo desde `data/productos.csv`, exponerlo con una API y administrarlo desde un Front autenticado.

**Stack obligatorio:** NestJS (API) · Next.js/React (Front) · PostgreSQL 16.

**Repositorio:** https://github.com/lodeharri/productos-upc

> **Rama `refactor/good-practices`:** esta rama rompe a propósito el contrato inseguro del PDF y aplica buenas prácticas de seguridad. `main` conserva la entrega original que cumple el contrato del enunciado.

## Funcionalidad implementada

- [x] HU-01 · Catálogo en Categoría → Subcategoría → Producto y carga idempotente del CSV.
- [x] HU-02 · CRUD de productos (API + Front), validaciones, detalle y confirmación de borrado.
- [x] HU-03 · Login con `POST`, JWT HS256 de vida corta, refresh rotativo, cookies `HttpOnly` y logout con revocación.
- [x] HU-04 · Manager solo consulta; permisos aplicados en la API (403) y UI sin acciones.
- [x] HU-E1 · Tests Jest de campos obligatorios, UPC único, login y roles.
- [x] HU-E2 · `GET /health` con estado de API y base de datos; usado por el healthcheck de Docker.
- [x] HU-E3 · Selección dependiente Categoría → Subcategoría en el formulario.
- [x] Vista de revisión solo para admin: ver, corregir o eliminar los productos `NEEDS_REVIEW`.
- [x] Landing con “Ver catálogo” visible solo si hay sesión activa.
- [x] Consulta de solo lectura de Categorías y Subcategorías para formularios y filtros.
- [x] Banner informativo cuando la consulta no devuelve resultados.

---

## Inicio rápido (Docker)

Requisitos: Docker Engine + Compose v2. No hace falta Node instalado.

```bash
cp .env.example .env   # JWT_SECRET es obligatorio (mínimo 32 caracteres)
docker compose up --build
```

Esto levanta:

| Servicio | URL | Notas |
|---|---|---|
| Front | http://localhost:3001 | Next.js |
| API | http://localhost:3000 | NestJS |
| PostgreSQL | localhost:5432 | usuario `prueba`, base `productos_upc` |
| Adminer (opcional) | http://localhost:8081 | `docker compose --profile tools up -d` |

Al arrancar, la API aplica las migraciones y ejecuta la carga inicial del CSV **solo si la tabla de productos está vacía**. Así las ediciones y borrados manuales sobreviven a un reinicio del contenedor. Para reimportar el CSV de forma explícita: `pnpm seed` o `POST /load` con sesión admin.

### Credenciales

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin (CRUD) |
| `manager@prueba.local` | `Manager123!` | manager (solo GET) |

Ejemplo de login. Las credenciales viajan en el body y la API responde con cookies `HttpOnly` (access + refresh):

```bash
curl -i -c cookies.txt -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'

# Peticiones autenticadas usando la cookie
curl -b cookies.txt http://localhost:3000/products
```

El Front no llama a la API directamente: usa el proxy same-origin de Next en `/api/*` y las cookies viajan solas.

---

## Inicio local (sin Docker para API/Front)

```bash
# 0. Variables de entorno (los .env reales no se versionan)
cp .env.example .env
cp api/.env.example api/.env
cp web/.env.example web/.env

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
# o, con sesión admin (cookie): el endpoint ahora exige rol admin
curl -X POST -b cookies.txt http://localhost:3001/api/load
```

La carga es idempotente: se puede ejecutar varias veces sin duplicar productos. Devuelve un resumen con filas leídas, activas, en revisión, categorías y subcategorías.

**¿Por qué no duplica?** Cada fila del CSV se identifica con `sourceLine` y se persiste con `upsert`: inserta si no existe y actualiza si ya existe. Categorías, subcategorías y usuarios también usan `upsert` por su código o username. Antes de reaplicar, las filas importadas pasan temporalmente a `NEEDS_REVIEW` para liberar el índice único parcial; luego se vuelven a marcar como `ACTIVE` las que corresponden. Resultado verificado: segunda ejecución con `inserted: 0` y `updated: 120`.

**Excepción:** si eliminas un producto desde la app y vuelves a ejecutar la carga, se restaura, porque el CSV es la fuente oficial del negocio.

---

## Pruebas

```bash
cd api
pnpm test
```

Cubren: campos obligatorios (`upcCode`, `categoryCode`, `subCategoryCode`), UPC único, login genérico (sin enumeración de usuarios), hashing de contraseñas, expiración del access token, rotación del refresh token, permisos por rol, paginación, filtros, búsqueda por nombre/UPC, acceso a productos en revisión y consulta de solo lectura de categorías/subcategorías. **34 tests, 7 suites.**

También se verificó el contrato con la API levantada: 401 sin cookie/token, 403 para manager en mutaciones y en revisión, 400 de validación, 404 de producto inexistente, 409 de UPC duplicado, 201/200 en creación/edición y paginación/filtros.

El Front se validó con pruebas de humo reales en navegador headless (Playwright): login, 30 filas, búsqueda, chips, paginación, creación, UPC duplicado, modal, vista de revisión (ver/editar/eliminar), persistencia tras reinicio del API, manager sin acciones, landing sin “Ver catálogo” cuando no hay sesión y banner de “sin resultados”.

### Prueba manual rápida

1. Abre http://localhost:3001: sin sesión solo debe verse **Iniciar sesión**.
2. Inicia sesión con admin. Verifica 30 productos y paginación “1 de 4”.
3. Prueba el buscador (`leche`, `778100`), los chips de categoría y **Filtrar**. Prueba también un término inexistente: debe aparecer el banner “No encontramos productos” con **Limpiar filtros**.
4. En el formulario de producto, verifica que Categoría y Subcategoría se llenan desde los endpoints de **solo lectura**; al cambiar categoría se recargan las subcategorías.
5. Edita un producto y pon la fecha de modificación en `2026-12-02 23:30` (UTC). Guarda y confirma que la tabla muestra `2026-12-02 23:30`, no el día 03.
5. Abre **En revisión**: verás los 4 productos con problemas y sus motivos.
6. En uno de ellos pulsa **Editar**, corrige los campos y guarda: pasa al catálogo activo.
7. En otro pulsa **Eliminar** y confirma en el modal.
8. Crea o edita un producto normal y comprueba validaciones.
9. Cierra sesión, entra como manager y verifica que no hay crear/editar/eliminar ni vista de revisión.

---

## Arquitectura

### Backend (NestJS + Prisma)

```text
api/
├── prisma/
│   ├── schema.prisma          # Modelos: Category, SubCategory, Product, User, RefreshToken, ImportRun
│   └── migrations/            # SQL versionado + índice único parcial de UPC activo
├── src/
│   ├── main.ts                # Bootstrap: CORS con allowlist, ValidationPipe y filtro global de errores
│   ├── app.module.ts          # Composition root: une todos los módulos
│   ├── prisma/                # PrismaService (conexión a PostgreSQL)
│   ├── catalog-import/        # Lectura, normalización, idempotencia y POST /load (admin)
│   ├── auth/                  # POST login, cookies HttpOnly, JWT corto + refresh rotativo, guards y rate limiting
│   ├── products/              # CRUD, DTOs, paginación, filtros y reglas de UPC
│   ├── categories/            # Consulta de solo lectura
│   ├── health/                # GET /health (API + DB)
│   ├── common/filters/        # Errores sin filtrar stack ni detalle interno en 5xx
│   └── seed/                  # CLI que ejecuta la carga del CSV (hashea contraseñas)
```

Flujo de una petición: `Controller → Service → Prisma → PostgreSQL`. Los controllers solo traducen HTTP; los services concentran reglas de negocio; Prisma encapsula el acceso a datos. Los guards, DTOs y el filtro de excepciones son transversales.

**Patrones usados:** módulos e inyección de dependencias de NestJS, Guard para sesión (cookie/Bearer) y roles, rate limiting en login, Pipeline para normalizar el CSV por pasos, DTO + validación y un mapper que convierte `BigInt`/`Date` a JSON seguro.

### Frontend (Next.js App Router)

```text
web/
├── app/
│   ├── layout.tsx             # Layout raíz + SessionProvider
│   ├── page.tsx               # Landing pública
│   ├── login/                 # Login y logout
│   ├── api/[...path]/         # Proxy same-origin hacia la API (/api/*)
│   └── products/
│       ├── page.tsx           # Listado + filtros + paginación + modal
│       ├── ProductForm.tsx    # Formulario reutilizado para crear/editar
│       ├── new/               # Alta
│       └── [id]/              # Detalle y edición
├── components/
│   ├── AppShell.tsx           # Header, navegación y sesión
│   └── ui/                    # Átomos reutilizables
│       ├── Button.tsx         # Un solo botón para toda la app
│       ├── Table.tsx          # Primitivas de tabla
│       ├── PageHeader.tsx     # Títulos y acciones de página
│       ├── Field.tsx          # Label + input + error
│       ├── Alert.tsx          # Mensajes success/error/info
│       ├── Badge.tsx          # Roles y estados
│       ├── FilterChip.tsx     # Chips de categoría
│       ├── EmptyState.tsx     # Banner de sin resultados
│       ├── Pagination.tsx     # Controles de página
│       ├── Modal.tsx          # Modal accesible y temático
│       └── ConfirmDialog.tsx  # Confirmación de borrado
└── lib/
    ├── api.ts                 # Cliente HTTP same-origin (/api) con cookies y refresh
    ├── session.tsx            # Sesión vía /auth/me y logout con revocación
    ├── format.ts              # Fechas UTC / inputs locales
    └── types.ts               # Contratos de la API
```

La UI sigue un enfoque atómico: los átomos viven en `components/ui`, se combinan en moléculas (`PageHeader`, `Pagination`, `ConfirmDialog`) y se usan en las páginas. Así el botón, la tabla, el título y el modal se ven y se comportan igual en toda la aplicación; si cambia el diseño, se cambia en un solo lugar.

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

### Ruta del CSV

La fuente oficial vive en `productos-upc/data/productos.csv` y está versionada en el repositorio. El seed y `POST /load` la resuelven desde la ubicación del código, **no desde el cwd**:

- Local: `api/src/catalog-import` o `api/dist/catalog-import` → `../../../data/productos.csv` (repo).
- Docker: `api/dist/catalog-import` → `/data/productos.csv` montado desde `./data`.
- `CSV_PATH` puede sobreescribir la ruta (Docker lo usa explícitamente).

Así el proceso no lee por accidente el CSV del paquete original fuera del repositorio.

### UPC numérico

Se guarda como `BIGINT` (como pide el enunciado) y se expone como string de 12 dígitos, preservando el cero inicial en la respuesta.

### Fechas en UTC (sin saltos de día)

El formulario captura y muestra las fechas en **UTC**, igual que la API y la tabla. El `datetime-local` no se interpreta con la zona horaria del navegador; se toma literalmente como UTC y se envía como ISO 8601 (`...Z`).

Esto evita el desfase que ocurría antes: en `America/El_Salvador` (UTC-6), una fecha local de `2026-12-02 23:30` se convertía a `2026-12-03 05:30Z` y la tabla mostraba el día 03. Ahora se guarda y se muestra como `2026-12-02 23:30`.

### ORM

Se eligió **Prisma** por migraciones reproducibles y seed idempotente con `upsert`. El diseño físico queda versionado en `api/prisma/migrations`.

### Paginación, filtros y experiencia de uso

Estas decisiones buscan que el catálogo siga siendo usable cuando crezca y que la interfaz no haga trabajo innecesario:

- **Paginación de 30 (máximo 100):** el catálogo puede crecer; no conviene traer todo en una sola consulta ni renderizar cientos o miles de filas. `meta` entrega `total` y `totalPages`. El límite máximo evita que un cliente pida todo con `limit=999999`. El valor 30 es configurable; el máximo protege la API.
- **Filtros en el servidor:** con paginación, filtrar en el cliente solo filtraría la página actual. El servidor devuelve la página correcta y el total filtrado. `categoryCode`/`subCategoryCode` reducen el conjunto; `upcCode` exacto permite el pre-chequeo de duplicados sin descargar todo el catálogo.
- **Búsqueda por nombre o UPC:** el buscador es el control principal de la barra. Coincide por nombre con `contains` case-insensitive y por UPC exacto o prefijo numérico. La búsqueda se aplica con **Filtrar**, no al escribir.
- **Chips de categoría en lugar de otro select:** solo hay 5 categorías; los chips muestran todas las opciones de un vistazo y evitan llenar la barra de cajas. La subcategoría aparece únicamente cuando se elige una categoría, porque no tiene sentido mostrarla antes.
- **Botón Filtrar explícito:** cambiar un chip o select no debe disparar una petición por cada cambio (elegir categoría y luego subcategoría serían dos llamadas). El usuario elige y aplica; se evita tráfico innecesario y se controla cuándo se consulta.
- **Subcategorías cacheadas:** la lista se pide una vez por categoría y se reutiliza en memoria; al volver a una categoría ya visitada no se repite la petición.
- **Sin recarga ni parpadeo:** el formulario de filtros hace `preventDefault`; la URL se actualiza con `history.replaceState`; la tabla se mantiene montada y solo se atenúa con “Actualizando…”. Así no se pierde el scroll ni se produce un salto de layout.
- **Estado en la URL:** `?page=4&search=leche&categoryCode=BEB&subCategoryCode=BEB-AGU` permite compartir o recargar una vista filtrada. Se usa `replaceState` para no crear una entrada de historial por cada cambio.
- **Tabla con layout fijo:** `table-layout: fixed` + anchos por columna evitan que las columnas cambien de tamaño al filtrar; el UPC y los encabezados se mantienen legibles y las acciones quedan en una línea.
- **Componentes atómicos:** `Button`, `Table`, `PageHeader`, `Field`, `Alert`, `Badge`, `Pagination`, `Modal`, `ConfirmDialog` y `EmptyState` centralizan el diseño y evitan duplicar estilos o comportamiento. El modal reemplaza `window.confirm` para tener una confirmación temática, accesible y consistente.
- **Banner de sin resultados:** si la consulta devuelve 0 filas, se muestra un `EmptyState` con el término/filtros aplicados y una acción para limpiar. En la vista de revisión, si no quedan registros, indica que todo el catálogo está activo.
- **Prefetch de Next controlado:** los enlaces de acciones de tabla y navegación usan `prefetch={false}`. Next App Router precarga automáticamente los `<Link>` que entran en el viewport; con 30 filas × “Ver/Editar” eso genera decenas de peticiones RSC `_rsc` sin interacción. Las peticiones de datos solo ocurren al filtrar, paginar o entrar a una ruta.

### Docker

- `docker compose up --build` levanta DB + API + Front.
- La API aplica migraciones y ejecuta el seed al iniciar **solo si la tabla de productos está vacía**. Ediciones y borrados manuales persisten entre reinicios; `pnpm seed` y `POST /load` reimportan explícitamente.
- El CSV se monta desde `./data` en `/data` (solo lectura) y el contenedor lo resuelve sin salir del repo.
- El Front se construye con `output: 'standalone'`.
- `GET /health` se usa como healthcheck del servicio `api`.

### Sesión con cookies y proxy same-origin

El navegador nunca recibe el JWT ni el refresh token. Next expone `/api/*` y hace proxy hacia la API; la API responde con dos cookies `HttpOnly`:

- `upc_access`: access token JWT HS256 de 15 minutos, `Path=/`.
- `upc_refresh`: token opaco de 7 días, `Path=/api/auth`, rotativo y revocable en base de datos.

Las cookies usan `SameSite=Lax` y `Secure` cuando la petición llega por HTTPS (`x-forwarded-proto`). El front usa `credentials: 'include'` y, ante un `401`, intenta un refresh una sola vez y reintenta la petición. Al cerrar sesión se revoca el refresh token y se limpian ambas cookies.

### Borrado con `DELETE`

El borrado usa `DELETE /products/:id` (solo admin) y el Front lo llama con la cookie de sesión. El antiguo `GET /products/:id/delete` del contrato del PDF se eliminó: un GET no debe mutar estado.

### Re-ejecutar la carga

El arranque del contenedor **solo siembra si la base está vacía**, para no pisar ediciones ni borrados. La reimportación explícita se hace con `pnpm seed` o `POST /load`; como el CSV es la fuente oficial, esas ejecuciones restauran los registros del archivo. Sigue siendo idempotente y no duplica.

### Revisión de productos con problemas

Los 4 registros que no cumplen las reglas quedan en `NEEDS_REVIEW` y no aparecen en el catálogo normal. Para gestionarlos:

1. Inicia sesión como `admin@prueba.local`.
2. En **Productos**, pulsa el chip **En revisión**.
3. La tabla muestra el motivo (`duplicado_upc`, `padding_collision`, `subcategoria_vacia`, etc.) debajo de la descripción. Si falta categoría, subcategoría o UPC, se muestra `—`.
4. **Editar**: corrige los campos obligatorios. Al guardar, el producto pasa a `ACTIVE` y aparece en el catálogo.
5. **Eliminar**: confirma en el modal; el registro desaparece.
6. El rol `manager` no ve la vista de revisión y la API responde `403` si intenta consultarla.

Si un producto en revisión tiene un UPC que ya existe en el catálogo activo, la API responde `409`: hay que cambiar el UPC o eliminar el registro.

### Categorías y subcategorías (solo lectura)

La prueba pide consulta de solo lectura para los formularios, no CRUD:

- `GET /categories` devuelve las 5 categorías (`BEB`, `LAC`, `LIM`, `PAN`, `SNK`).
- `GET /categories/:categoryCode/subcategories` devuelve las subcategorías de una categoría (17 en total).
- Ambos endpoints están protegidos y disponibles para `admin` y `manager`.
- `POST/PUT/DELETE /categories...` no existen; por ejemplo, `POST /categories` responde `404`.
- El formulario de producto usa `getCategories()` al montar y `getSubCategories(categoryCode)` al elegir categoría; los filtros de la lista usan los mismos endpoints.
- La lista de subcategorías se cachea en memoria por categoría para no repetir la consulta.

---

## Buenas prácticas implementadas en esta rama

Esta rama reemplaza el esquema inseguro que exigía el PDF por uno seguro:

| Antes (contrato del PDF) | Ahora (`refactor/good-practices`) |
|---|---|
| `GET /auth/login` con credenciales en la URL | `POST /auth/login` con body JSON |
| El Front enviaba `X-Jwt-Secret` | `JWT_SECRET` vive solo en el backend (`env`, mínimo 32 caracteres) |
| JWT sin expiración | Access token de 15 min + refresh rotativo de 7 días con revocación |
| Token en `localStorage` | Cookies `HttpOnly` + `SameSite=Lax` + `Secure` en HTTPS |
| Token en el body en mutaciones | Cookie de sesión y, para clientes API, `Authorization: Bearer` |
| Contraseñas legibles en la DB | Hash `scrypt` con sal (formato versionado); el seed guarda hashes |
| CORS abierto (`*`) | Allowlist en `CORS_ORIGINS` + `credentials: true` |
| `POST /load` sin token | Exige sesión con rol admin |
| Borrado por `GET /products/:id/delete` | `DELETE /products/:id` |
| Errores que enumeraban usuarios | `401 Credenciales inválidas` para usuario inexistente o contraseña incorrecta |
| Sin límite de intentos | Rate limiting en memoria para login (10 intentos / 15 min por IP+usuario) |
| `.env` versionado en repo público | `.env` fuera del repo; solo se versionan los `.example` |

### Decisiones y límites conocidos

- **KDF:** se usa `scrypt` de Node (`N=16384, r=8, p=1`, sal de 16 bytes) en lugar de Argon2 para evitar dependencias nativas en Docker; es un KDF lento recomendado por OWASP. El formato permite migrar a Argon2id sin romper hashes existentes.
- **Rate limiting en memoria:** suficiente para una instancia; en producción con varias réplicas se movería a Redis o al reverse proxy.
- **Seed automático al iniciar el contenedor:** cómodo para revisar, pero puede restaurar productos borrados. En producción se ejecutaría como un job único y controlado.
- **Índice único parcial en SQL crudo:** Prisma no modela índices parciales; se crea en la migración y se aplica con `migrate deploy`.
- **HTTPS:** las cookies `Secure` dependen de que el despliegue real termine TLS en un proxy que envíe `x-forwarded-proto: https`.
- **Sin E2E versionado en CI:** se ejecutó un smoke test real con Playwright; el siguiente paso sería incorporarlo al pipeline.

---

## Endpoints

El Front consume todo a través de `/api/*` (proxy same-origin de Next). Los endpoints de abajo son las rutas internas de la API.

| Método | Ruta | Estado |
|---|---|---|
| `GET` | `/health` | Público |
| `POST` | `/load` | Solo admin |
| `POST` | `/auth/login` | Público; devuelve cookies de sesión |
| `POST` | `/auth/refresh` | Rota el refresh token |
| `POST` | `/auth/logout` | Revoca el refresh token y limpia cookies |
| `GET` | `/auth/me` | Sesión actual (access token) |
| `GET` | `/products?page=1&limit=30&categoryCode=&subCategoryCode=&upcCode=` | Admin y manager |
| `GET` | `/products/:id` | Admin y manager |
| `POST` | `/products` | Solo admin |
| `PUT/PATCH` | `/products/:id` | Solo admin |
| `DELETE` | `/products/:id` | Solo admin |
| `GET` | `/categories` | Solo lectura; admin y manager |
| `GET` | `/categories/:categoryCode/subcategories` | Solo lectura; admin y manager |

### Paginación y filtros de productos

```text
GET /products?page=1&limit=30&categoryCode=BEB&subCategoryCode=BEB-AGU
```

- `page`: página (default `1`).
- `limit`: tamaño (default `30`, máximo `100`).
- `categoryCode`: filtra por categoría.
- `subCategoryCode`: filtra por subcategoría (puede usarse sola o con categoría).
- `upcCode`: filtro exacto de 12 dígitos, usado por el Front para avisar de un UPC duplicado antes de guardar.
- `search`: busca por nombre (coincidencia parcial case-insensitive) y por UPC exacto o por prefijo numérico.
- `status`: `ACTIVE` (default) o `NEEDS_REVIEW`. La vista de revisión es solo para admin; el manager recibe `403`.

En el Front, la barra de filtros tiene un buscador principal, chips de categoría y un select de subcategoría que aparece solo al elegir categoría. Los filtros se seleccionan en borrador y se aplican con **Filtrar**; cambiar un chip, select o escribir en el buscador **no** dispara la consulta de productos. La lista de subcategorías se pide una vez por categoría y se cachea en memoria. Mientras llega una respuesta, la tabla anterior sigue visible con el indicador “Actualizando…”, y la URL se sincroniza con `history.replaceState` (sin recargar la página).

Respuesta:

```json
{
  "data": [],
  "meta": { "page": 1, "limit": 30, "total": 116, "totalPages": 4 }
}
```

---

## Uso de IA

Toda la documentación está en [`ia/`](./ia/): herramientas, prompts, planes y qué se aceptó, modificó o descartó.
