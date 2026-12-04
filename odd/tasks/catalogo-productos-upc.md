# Catálogo de Productos UPC — NestJS + Next.js + PostgreSQL

Branch: `main` · Delivery: repo público en GitHub (`lodeharri/productos-upc`) · Test runner: Jest (API)

## Specs

- **S1 — Stack y estructura.** Backend Node.js + NestJS; Frontend ReactJS + Next.js; PostgreSQL 16 con el `docker-compose.yml` entregado. TypeScript. ORM libre (se elige Prisma).
- **S2 — Carga inicial (HU-01).** Cargar `data/productos.csv` (120 filas) sin perder ningún registro. La carga debe ser idempotente: ejecutarla de nuevo no duplica. Devuelve un resumen con cantidad de categorías, subcategorías y productos.
- **S3 — Catálogo y estados.** `UpcCode` único en el catálogo visible, numérico de 12 dígitos. Los registros sucios se conservan con estado `NEEDS_REVIEW`; solo los `ACTIVE` se exponen por la API. Un producto pertenece a una sola subcategoría; la subcategoría pertenece a una categoría.
- **S4 — Usuarios y roles (HU-03).** La carga crea `admin@prueba.local / Admin123!` (rol `admin`) y `manager@prueba.local / Manager123!` (rol `manager`). La contraseña debe poder leerse desde la base de datos.
- **S5 — Login (HU-03).** `GET /auth/login?username=@username&password=@password` con header `X-Jwt-Secret`; devuelve `{ accessToken }`. JWT HS256 firmado con el secreto recibido, sin expiración, con el rol incluido. Credenciales inválidas: `401` indicando si falló el usuario o la contraseña.
- **S6 — Autorización (HU-03/HU-04).** Todos los endpoints de productos y categorías exigen token válido. En GET: `Authorization: Bearer`. En crear/editar/eliminar: campo `token` en el body. Sin token o inválido: `401`. `manager` solo GET; si intenta mutar: `403`. `admin` puede todo.
- **S7 — Productos (HU-02).** `GET /products`, `GET /products/:id`, `POST /products`, `PUT|PATCH /products/:id`, `GET /products/:id/delete`. 404 si no existe. 400 si falta `upcCode`, `categoryCode` o `subCategoryCode`. 400/409 si el UPC ya existe. La respuesta de error incluye el mensaje técnico completo y su detalle.
- **S8 — Categorías (solo lectura).** `GET /categories` y `GET /categories/:categoryCode/subcategories`, protegidos y disponibles para ambos roles.
- **S9 — Fechas.** Entrada y salida en UTC ISO 8601 (`YYYY-MM-DDTHH:mm:ssZ`).
- **S10 — CORS.** La API acepta peticiones desde cualquier origen.
- **S11 — Front (HU-02/HU-04).** Login/logout con token en `localStorage`; el Front envía `X-Jwt-Secret` y el token en cada request. Listado con UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y modificación. Detalle, crear, editar y eliminar con confirmación. El formulario usa listas de categorías/subcategorías existentes; la subcategoría debe pertenecer a la categoría. Manager no ve acciones de escritura.
- **S12 — Docker.** `docker compose up --build` levanta PostgreSQL, API y Front de forma reproducible.
- **S13 — IA y commits.** Carpeta `ia/` con herramientas, prompts, planes y criterio de aceptación/descarte. Historial de commits incremental con Conventional Commits.
- **S14 — Extras (si el tiempo alcanza).** `GET /health` (API + DB) y tests Jest de campos obligatorios, UPC único, login y permisos. Selección dependiente Categoría → SubCategoría en el Front.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S12, S13 | inline | completed | `9404e4d` |
| T2 | S2, S3 | inline | completed | `9404e4d` |
| T3 | S4, S5, S6 | inline | completed | `beb87af` |
| T4 | S7, S8, S9, S10 | inline | completed | `beb87af` |
| T5 | S11 | inline | completed | `2bdffec` |
| T6 | S14 | inline | completed | `295fa74` |
| T7 | S13 | inline | completed | docs commit |

## Log

- **L1 (2026-12-04):** “Crea una carpeta nueva en esta ruta que es en la que vamos a iniciar todo, en esta puedes añadir el docker compose y podriamos incluir levantar el back y el front tambien con dokcer de forma sencilla para agilizar la revision, cada desicion importante la mencionas aca y la explicas al igual que las malas practicas que exige el documento y como se solucionarian, haz los commits estrategicos sin exagerar, revisa si puedes crear el repo obligatorio en github de lodeharri para seguir las recomendaciones de la prueba”
- **L2:** Se elige Prisma por migraciones reproducibles y seed idempotente. Se elige `docker compose` con build de producción para revisión en un comando.
- **L3:** El CSV contiene 120 filas y anomalías deliberadas (duplicados, UPC inválidos, campos vacíos, fecha no ISO, fila desplazada). Decisión: conservar todas las filas con `status` y `rawData`; exponer solo `ACTIVE`; índice único parcial sobre UPC activo.
- **L4:** Verificación de la carga: 120 filas → 116 `ACTIVE` + 4 `NEEDS_REVIEW`; 5 categorías, 17 subcategorías; segunda ejecución con `inserted: 0, updated: 120`.
- **L5:** Contrato de API verificado: login admin/manager, 401 sin token/secreto/token inválido, 403 de manager en POST y en `GET .../delete`, 400 de validación, 404 inexistente, 409 UPC duplicado, 201/200 de create/update, 200 de delete.
- **L6:** El navegador no permite body en `GET`; el borrado definido como `GET /products/:id/delete` usa `Authorization: Bearer`. El guard acepta header y body.
- **L7:** `docker compose up --build` validado: API `/health` 200, Front 200 en `/`, `/login`, `/products`, `/products/new`, `/products/1` y `/products/1/edit`; CORS preflight 204 con `X-Jwt-Secret` permitido.
- **L8:** Repositorio público creado en `https://github.com/lodeharri/productos-upc` y primer push de la rama `main`.
