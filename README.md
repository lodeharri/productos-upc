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

**¿Por qué no duplica?** Cada fila del CSV se identifica con `sourceLine` y se persiste con `upsert`: inserta si no existe y actualiza si ya existe. Categorías, subcategorías y usuarios también usan `upsert` por su código o username. Antes de reaplicar, las filas importadas pasan temporalmente a `NEEDS_REVIEW` para liberar el índice único parcial; luego se vuelven a marcar como `ACTIVE` las que corresponden. Resultado verificado: segunda ejecución con `inserted: 0` y `updated: 120`.

**Excepción:** si eliminas un producto desde la app y vuelves a ejecutar la carga, se restaura, porque el CSV es la fuente oficial del negocio.

---

## Pruebas

```bash
cd api
pnpm test
```

Cubren: campos obligatorios (`upcCode`, `categoryCode`, `subCategoryCode`), UPC único, login (usuario/contraseña/secreto), permisos por rol, paginación y filtros. **18 tests, 4 suites.**

También se verificó el contrato completo con la API levantada: 401 sin token, 403 para manager en mutaciones, 400 de validación, 404 de producto inexistente, 409 de UPC duplicado, 201/200 en creación/edición y paginación/filtros.

El Front se validó con una prueba de humo real en navegador headless (Playwright): login, 30 filas por página, filtros por categoría/subcategoría, paginación, navegación directa por URL (`?page=4`), creación, bloqueo de UPC duplicado, modal de eliminación con confirmación real y ausencia de acciones de escritura para manager.

### Prueba manual rápida

1. Abre http://localhost:3001 e inicia sesión con admin.
2. Verifica que el listado muestra **30 productos** y la paginación “1 de 4”.
3. Elige categoría `BEB` y pulsa **Filtrar**; luego elige `BEB-AGU` y pulsa **Filtrar**. Cambiar un select no debe consultar ni recargar.
4. Pulsa “Eliminar” en un producto: debe abrirse un **modal temático**, no un `alert` nativo.
5. Crea o edita un producto y comprueba la validación y la selección dependiente.
6. Cierra sesión, entra como manager y verifica que no aparecen crear/editar/eliminar.

---

## Arquitectura

### Backend (NestJS + Prisma)

```text
api/
├── prisma/
│   ├── schema.prisma          # Modelos: Category, SubCategory, Product, User, ImportRun
│   └── migrations/            # SQL versionado + índice único parcial de UPC activo
├── src/
│   ├── main.ts                # Bootstrap: CORS, ValidationPipe y filtro global de errores
│   ├── app.module.ts          # Composition root: une todos los módulos
│   ├── prisma/                # PrismaService (conexión a PostgreSQL)
│   ├── catalog-import/        # Lectura, normalización, idempotencia y POST /load
│   ├── auth/                  # Login, JWT HS256, guards y extracción de token
│   ├── products/              # CRUD, DTOs, paginación, filtros y reglas de UPC
│   ├── categories/            # Consulta de solo lectura
│   ├── health/                # GET /health (API + DB)
│   ├── common/filters/        # Respuestas de error con mensaje técnico y detalle
│   └── seed/                  # CLI que ejecuta la carga del CSV
```

Flujo de una petición: `Controller → Service → Prisma → PostgreSQL`. Los controllers solo traducen HTTP; los services concentran reglas de negocio; Prisma encapsula el acceso a datos. Los guards, DTOs y el filtro de excepciones son transversales.

**Patrones usados:** módulos e inyección de dependencias de NestJS, Strategy para extraer el token (header/body), Guard + Decorador para roles, Pipeline para normalizar el CSV por pasos, DTO + validación y un mapper que convierte `BigInt`/`Date` a JSON seguro.

### Frontend (Next.js App Router)

```text
web/
├── app/
│   ├── layout.tsx             # Layout raíz + SessionProvider
│   ├── page.tsx               # Landing pública
│   ├── login/                 # Login y logout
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
│       ├── Pagination.tsx     # Controles de página
│       ├── Modal.tsx          # Modal accesible y temático
│       └── ConfirmDialog.tsx  # Confirmación de borrado
└── lib/
    ├── api.ts                 # Único cliente HTTP: X-Jwt-Secret + token
    ├── session.tsx            # Sesión en localStorage y ruta protegida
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

### UPC numérico

Se guarda como `BIGINT` (como pide el enunciado) y se expone como string de 12 dígitos, preservando el cero inicial en la respuesta.

### ORM

Se eligió **Prisma** por migraciones reproducibles y seed idempotente con `upsert`. El diseño físico queda versionado en `api/prisma/migrations`.

### Paginación, filtros y experiencia de uso

Estas decisiones buscan que el catálogo siga siendo usable cuando crezca y que la interfaz no haga trabajo innecesario:

- **Paginación de 30 (máximo 100):** el catálogo puede crecer; no conviene traer todo en una sola consulta ni renderizar cientos o miles de filas. `meta` entrega `total` y `totalPages`. El límite máximo evita que un cliente pida todo con `limit=999999`. El valor 30 es configurable; el máximo protege la API.
- **Filtros en el servidor:** con paginación, filtrar en el cliente solo filtraría la página actual. El servidor devuelve la página correcta y el total filtrado. `categoryCode`/`subCategoryCode` reducen el conjunto; `upcCode` exacto permite el pre-chequeo de duplicados sin descargar todo el catálogo.
- **Botón Filtrar explícito:** cambiar un select no debe disparar una petición por cada cambio (elegir categoría y luego subcategoría serían dos llamadas). El usuario elige y aplica; se evita tráfico innecesario y se controla cuándo se consulta.
- **Subcategorías cacheadas:** la lista se pide una vez por categoría y se reutiliza en memoria; al volver a una categoría ya visitada no se repite la petición.
- **Sin recarga ni parpadeo:** el formulario de filtros hace `preventDefault`; la URL se actualiza con `history.replaceState`; la tabla se mantiene montada y solo se atenúa con “Actualizando…”. Así no se pierde el scroll ni se produce un salto de layout.
- **Estado en la URL:** `?page=4&categoryCode=BEB&subCategoryCode=BEB-AGU` permite compartir o recargar una vista filtrada. Se usa `replaceState` para no crear una entrada de historial por cada cambio.
- **Tabla con layout fijo:** `table-layout: fixed` + anchos por columna evitan que las columnas cambien de tamaño al filtrar; el UPC y los encabezados se mantienen legibles y las acciones quedan en una línea.
- **Componentes atómicos:** `Button`, `Table`, `PageHeader`, `Field`, `Alert`, `Badge`, `Pagination`, `Modal` y `ConfirmDialog` centralizan el diseño y evitan duplicar estilos o comportamiento. El modal reemplaza `window.confirm` para tener una confirmación temática, accesible y consistente.

### Docker

- `docker compose up --build` levanta DB + API + Front.
- La API aplica migraciones y ejecuta el seed al iniciar (idempotente).
- El Front se construye con `output: 'standalone'`.
- `GET /health` se usa como healthcheck del servicio `api`.

### Borrado vía `GET`

El enunciado define el borrado como `GET /products/:id/delete` en la tabla de “Endpoints esperados” (sección 9). Un navegador **no permite enviar body en un GET**, así que el Front manda el token en `Authorization: Bearer` para ese caso. El guard de la API acepta header o body, de modo que el contrato se cumple sin romper la plataforma web.

**Mejora real:** usar `DELETE /products/:id` con `Authorization: Bearer`. Se mantiene el `GET` porque el PDF lo exige explícitamente; el cambio está documentado como adaptación y no se implementa para no romper el contrato evaluado.

### Re-ejecutar la carga

La carga se ejecuta al iniciar el contenedor de la API y también con `pnpm seed` o `POST /load`. Como el CSV es la fuente oficial, volver a ejecutarla restaura los registros del archivo; es idempotente y no duplica.

---

## Malas prácticas que exige el enunciado (y cómo se resolverían)

El PDF pide un esquema de autenticación **deliberadamente inseguro**. Se implementa tal cual para cumplir los criterios, pero cada requisito queda documentado con su riesgo y la mejora concreta. **Estas mejoras están documentadas, no implementadas en el código de la prueba**, porque cambiar el contrato haría fallar los criterios de aceptación.

| Requisito del PDF | Riesgo | Cómo se haría bien |
|---|---|---|
| Login por `GET` con usuario y contraseña en la URL | Credenciales en logs, proxies e historial | `POST /auth/login` con body, HTTPS obligatorio y rate limiting |
| El Front envía `X-Jwt-Secret` | El secreto HMAC queda en el navegador; cualquiera puede firmar tokens | Secreto solo en el servidor (`env`/secret manager); el Front solo guarda y envía el **access token** |
| JWT sin expiración | Token robado válido para siempre | Access token corto + refresh token rotativo + revocación |
| Token en el body en crear/editar/eliminar | Aparece en logs y analytics | `Authorization: Bearer` en todas las peticiones |
| Contraseñas legibles en la DB | Un dump compromete todas las cuentas | Hash lento con Argon2/bcrypt + sal; para soporte, un flujo de reseteo seguro, no leer la contraseña |
| CORS abierto | Cualquier origen puede llamar a la API | Lista blanca de orígenes + credenciales |
| Token en `localStorage` | Un XSS puede robar la sesión | Cookie `HttpOnly`/`Secure` + CSP estricta |
| `POST /load` sin token | Cualquiera puede reejecutar la carga | Endpoint deshabilitado en producción o protegido por rol/admin |
| Borrado por `GET /products/:id/delete` | Un GET no debería mutar; además el navegador no permite body | `DELETE /products/:id` + `Authorization: Bearer` |
| Errores que distinguen “usuario no existe” de “contraseña incorrecta” | Facilita enumerar usuarios | Mensaje genérico + monitoreo de intentos + rate limiting |

### Otras decisiones de implementación mejorables

- **Seed automático al iniciar el contenedor**: cómodo para revisar, pero puede restaurar productos borrados. En producción se ejecutaría como un job único y controlado.
- **Índice único parcial en SQL crudo**: Prisma no modela índices parciales; se crea en la migración y se aplica con `migrate deploy`. Se mitigaría con un test de integridad en CI.
- **Sin rate limiting ni HTTPS en local**: se resuelven en el reverse proxy / balanceador de producción.
- **Sin E2E versionado en CI**: se ejecutó un smoke test real con Playwright; el siguiente paso sería incorporarlo al pipeline.

---

## Endpoints

| Método | Ruta | Estado |
|---|---|---|
| `GET` | `/health` | Implementado |
| `POST` | `/load` | Implementado (sin token) |
| `GET` | `/auth/login` | Implementado |
| `GET` | `/products?page=1&limit=30&categoryCode=&subCategoryCode=&upcCode=` | Implementado (admin y manager) |
| `GET` | `/products/:id` | Implementado (admin y manager) |
| `POST` | `/products` | Implementado (solo admin) |
| `PUT/PATCH` | `/products/:id` | Implementado (solo admin) |
| `GET` | `/products/:id/delete` | Implementado (solo admin) |
| `GET` | `/categories` | Implementado (admin y manager) |
| `GET` | `/categories/:categoryCode/subcategories` | Implementado (admin y manager) |

### Paginación y filtros de productos

```text
GET /products?page=1&limit=30&categoryCode=BEB&subCategoryCode=BEB-AGU
```

- `page`: página (default `1`).
- `limit`: tamaño (default `30`, máximo `100`).
- `categoryCode`: filtra por categoría.
- `subCategoryCode`: filtra por subcategoría (puede usarse sola o con categoría).
- `upcCode`: filtro exacto de 12 dígitos, usado por el Front para avisar de un UPC duplicado antes de guardar.

En el Front, los filtros se seleccionan en borrador y se aplican con el botón **Filtrar**. Cambiar un select **no** dispara la consulta de productos. La lista de subcategorías se pide una vez por categoría y se cachea en memoria. Mientras llega una respuesta, la tabla anterior sigue visible con el indicador “Actualizando…”, y la URL se sincroniza con `history.replaceState` (sin recargar la página).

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
