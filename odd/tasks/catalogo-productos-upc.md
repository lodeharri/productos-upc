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
- **S15 — Paginación y filtros.** `GET /products` devuelve 30 productos por defecto con metadatos de paginación. Filtros por `categoryCode`, `subCategoryCode` y `upcCode` exacto; respuesta `{ data, meta }`. **Por qué:** evitar traer todo el catálogo cuando crezca y mantener filtros/paginación consistentes en el servidor.
- **S16 — UI atómica y modal de borrado.** Componentes reutilizables (`Button`, `Table`, `PageHeader`, `Field`, `Alert`, `Badge`, `Pagination`, `Modal`, `ConfirmDialog`) usados en todas las pantallas. El borrado se confirma con un modal temático, no con `window.confirm`/`alert`. **Por qué:** un solo lugar para el diseño y una confirmación accesible/consistente.
- **S17 — Filtros con aplicación explícita.** Categoría y subcategoría se seleccionan en borrador y se aplican con el botón **Filtrar**; cambiar un select no consulta productos. Las subcategorías se cachean por categoría. La tabla permanece visible durante la carga y no hay recarga completa. **Por qué:** evitar una petición por cada cambio de select, reducir tráfico y eliminar el parpadeo.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S12, S13 | inline | completed | `9404e4d` |
| T2 | S2, S3 | inline | completed | `9404e4d` |
| T3 | S4, S5, S6 | inline | completed | `beb87af` |
| T4 | S7, S8, S9, S10 | inline | completed | `beb87af` |
| T5 | S11 | inline | completed | `2bdffec` |
| T6 | S14 | inline | completed | `295fa74` |
| T7 | S13 | inline | completed | `dea7fa7` |
| T8 | S15 | inline | completed | `a008c97`, `74d928d` |
| T9 | S16 | inline | completed | `74d928d` |
| T10 | S17 | inline | completed | `74d928d` |

## Log

- **L1 (2026-12-04):** “Crea una carpeta nueva en esta ruta que es en la que vamos a iniciar todo, en esta puedes añadir el docker compose y podriamos incluir levantar el back y el front tambien con dokcer de forma sencilla para agilizar la revision, cada desicion importante la mencionas aca y la explicas al igual que las malas practicas que exige el documento y como se solucionarian, haz los commits estrategicos sin exagerar, revisa si puedes crear el repo obligatorio en github de lodeharri para seguir las recomendaciones de la prueba”
- **L2:** Se elige Prisma por migraciones reproducibles y seed idempotente. Se elige `docker compose` con build de producción para revisión en un comando.
- **L3:** El CSV contiene 120 filas y anomalías deliberadas (duplicados, UPC inválidos, campos vacíos, fecha no ISO, fila desplazada). Decisión: conservar todas las filas con `status` y `rawData`; exponer solo `ACTIVE`; índice único parcial sobre UPC activo.
- **L4:** Verificación de la carga: 120 filas → 116 `ACTIVE` + 4 `NEEDS_REVIEW`; 5 categorías, 17 subcategorías; segunda ejecución con `inserted: 0, updated: 120`.
- **L5:** Contrato de API verificado: login admin/manager, 401 sin token/secreto/token inválido, 403 de manager en POST y en `GET .../delete`, 400 de validación, 404 inexistente, 409 UPC duplicado, 201/200 de create/update, 200 de delete.
- **L6:** El navegador no permite body en `GET`; el borrado definido como `GET /products/:id/delete` usa `Authorization: Bearer`. El guard acepta header y body.
- **L7:** `docker compose up --build` validado: API `/health` 200, Front 200 en `/`, `/login`, `/products`, `/products/new`, `/products/1` y `/products/1/edit`; CORS preflight 204 con `X-Jwt-Secret` permitido.
- **L8:** Repositorio público creado en `https://github.com/lodeharri/productos-upc` y primer push de la rama `main`.
- **L9 (2026-12-04):** “Vamos a hacer algunos cambios, primero agrega paginacion para que traiga los productos de a 30, crea filtros por categoria y subcategoria, cuando se da click a eliminar un producto, que muestre un modal mas bonito y acorde a la tematica de la pagina no solo un alert feo nativo de javascript. Tambien en el front modifica para que los componentes sean atomicos, me refiero a que crea un boton y el mismo se usa en donde se necesite para estandarizar el diseño al igual que las tablas o titulos, lo que veas como buen desarrollador que se pueda mejorar. Explica de forma sencilla y corta si es idempotente la alimentacion de la BD con el csv, si se corre varias veces este no se duplica. que arquitectura se uso tanto en el back como en el front y por que y graficala de forma sencilla explicando brevemente que hace cada carpeta. Cuales son las malas practicas que se implementaron y como se podrian mejorar.”
- **L10:** Implementado S15/S16. Verificación: `GET /products?page=1&limit=30` → 30/116, 4 páginas; página 4 → 26; filtros BEB (38), BEB+ BEB-AGU (10), subcategoría sola (11), UPC exacto (1); 400 en page/limit/UPC inválidos; manager puede filtrar. Smoke test Playwright: 30 filas, filtros, paginación, modal abre/cancela y manager sin acciones. Segundo smoke: crear producto, bloquear UPC duplicado en el Front, navegar a `?page=4`, confirmar borrado en el modal y volver a 116 activos + 4 en revisión. Tests API: 18/18. Cambios sin commit ni push por indicación del usuario.
- **L11:** Ajuste de tabla: `table-layout: fixed`, anchos por columna, fechas cortas en la tabla (UTC en el encabezado), `white-space: nowrap` en acciones y padding reducido. Verificado con Playwright y captura: anchos idénticos antes/después del filtro `[237,147,102,136,147,147,215]`, UPC y encabezados completos, tres acciones en una línea. Documentación de malas prácticas ampliada con borrado `GET` y errores diferenciados.
- **L12 (2026-12-04):** “Veo que los filtros de categoria y subcategoria hacen peticiones, esto puede consumir bastante si se quiere filtrar por subcategoria, pero comprendo que primero se debe elejir la categoria, para esto propongo implementar un boton que diga filtrar para que el usuario seleccione categoria o categoria y subcategoria y solo se consulte cuando se da click en filtrar, ademas cuando se filtra la pagina completa se recarga y se ve feo el parpadeo”
- **L13:** Implementado S17. Verificación Playwright: cambiar categoría/subcategoría → 0 peticiones a `/products`; pulsar Filtrar → 1 petición; BEB → 38 productos, BEB-AGU → 10; tabla visible durante la carga con indicador “Actualizando…”; `window.__noReload` persiste; subcategorías cacheadas (1 petición por categoría); Limpiar filtros vuelve a 116 y URL sin filtros; BEB página 2 → 8 filas.
- **L14 (2026-12-04):** “Perfecto, quedo documentado lo realizado y por que? como por ejemplo, se implemento la paginacion por si en algun momento se llena de datos no traiga todo de una consulta y pegue el sistema, o los filtros para evitar llamados innecesarios a los endpoints etc”
- **L15:** Documentado el porqué en `README.md` → “Paginación, filtros y experiencia de uso”: paginación para no traer todo el catálogo, filtros server-side para que la paginación sea correcta, botón Filtrar para evitar peticiones por cada cambio, caché de subcategorías, tabla sin desmontar para evitar parpadeo y URL como estado compartible. Enlazado desde `ia/README.md` y resumido en S15/S16/S17.
- **L16:** Commits creados y publicados: `a008c97` (API paginada/filtros), `74d928d` (UI atómica, filtros explícitos y modal) y `dea7fa7` (documentación). Push a `origin/main` en `https://github.com/lodeharri/productos-upc`.
- **L17:** Añadido `ia/prompts/02-evolucion.md` con los prompts 4-8 (paginación/filtros/modal/atómicos, aclaraciones JWT y tabla, filtros con botón, documentación del porqué y entrega). Los textos literales siguen en L9, L12 y L14. `ia/README.md` actualizado con el índice.
- **L18:** Añadido `ia/prompts/03-conversacion.md` con los extractos literales de los prompts (diagnóstico, decisiones, arranque, paginación/filtros/modal, JWT/tabla, filtro explícito, documentación y entrega) para que la carpeta `ia/` sea autocontenida. `ia/README.md` actualizado.
