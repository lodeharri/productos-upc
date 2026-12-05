# Uso de Inteligencia Artificial

## Herramienta

- **OpenCode** (agente de código) con el modelo `deepseek/deepseek-flash`.

## Enfoque

La IA se usó como copiloto para:

1. Leer y analizar el PDF y el CSV, detectando anomalías de datos.
2. Proponer la arquitectura y las decisiones de normalización.
3. Generar el scaffolding, la lógica de importación y la documentación.
4. Revisar el código y ejecutar verificaciones (build, migraciones, seed, Docker).

El criterio humano se aplicó en las decisiones de negocio: conservar las 120 filas, usar estados `ACTIVE`/`NEEDS_REVIEW`, índice único parcial y, en `main`, documentar las malas prácticas exigidas por el enunciado. En la rama `refactor/good-practices` esas mejoras se implementan y el contrato inseguro se rompe a propósito.

## Qué se aceptó, modificó o descartó

| Propuesta de la IA | Decisión | Motivo |
|---|---|---|
| Monorepo con pnpm workspaces | **Descartado** | Los Dockerfiles aislados por app son más simples y reproducibles |
| Dos apps independientes (`api/`, `web/`) | **Aceptado** | Menos configuración, builds separados |
| Prisma como ORM | **Aceptado** | Migraciones versionadas y seed idempotente |
| TypeORM | **Descartado** | Prisma ofrece mejor reproducibilidad para esta prueba |
| Carga con `POST /load` únicamente | **Modificado** | Comando CLI como mecanismo oficial + endpoint opcional que comparte el mismo servicio |
| Eliminar filas inválidas | **Descartado** | El enunciado exige no perder registros |
| Rellenar todos los UPC cortos con `0` | **Modificado** | Se rellena, pero con guarda de colisión; si choca, va a revisión |
| Guardar contraseñas legibles | **Rechazado en `refactor/good-practices`** | El PDF lo pedía, pero la rama guarda hashes `scrypt` con sal |
| JWT sin expiración y secreto en el Front | **Rechazado en `refactor/good-practices`** | Access token de 15 min, refresh rotativo y secreto solo en el backend |

## Decisiones de rendimiento y UX

El porqué de la paginación, los filtros en servidor, el botón **Filtrar**, la caché de subcategorías, la tabla sin desmontarse y los componentes atómicos está documentado en el `README.md`, sección **“Paginación, filtros y experiencia de uso”**.

## Buenas prácticas en la rama `refactor/good-practices`

`main` conserva el contrato inseguro del PDF. La rama `refactor/good-practices` lo rompe a propósito e implementa las mejoras: `POST /auth/login`, cookies `HttpOnly`, JWT corto + refresh rotativo revocable, contraseñas hasheadas con `scrypt`, CORS con allowlist, `DELETE /products/:id`, `POST /load` solo admin y `.env` fuera del repositorio. La tabla comparativa está en el `README.md`, sección **“Buenas prácticas implementadas en esta rama”**.

Los archivos de `prompts/` y `planes/` documentan el trabajo original sobre `main`; se conservan como histórico.

## Resultado verificado

- Carga: 120 filas → 116 activas + 4 en revisión; 5 categorías y 17 subcategorías.
- Idempotencia: segunda ejecución con `inserted: 0` y `updated: 120`.
- API: 401 sin cookie/token, 403 para manager, 400 de validación, 404 inexistente, 409 duplicado.
- Tests: 7 suites Jest, 34 tests, todos pasan (incluye hashing, expiración y rotación de refresh).
- Docker: `docker compose up --build` deja DB, API y Front arriba; `/health` 200 y Front 200. El seed de arranque solo corre si la tabla está vacía.
- Front: smoke test con Playwright (login, 30 filas, búsqueda, chips, paginación, modal, vista de revisión con edición/borrado, persistencia tras reinicio, manager sin acciones, landing sin “Ver catálogo” sin sesión y banner de sin resultados). Categorías y subcategorías se consultan en solo lectura para el formulario y los filtros. Escribir o cambiar chips/selects no consulta productos; se aplica solo al pulsar Filtrar y la tabla permanece visible durante la carga.
- Repositorio: https://github.com/lodeharri/productos-upc

## Archivos

- `prompts/01-brief.md` — prompts iniciales: diagnóstico, decisiones y arranque.
- `prompts/02-evolucion.md` — prompts de paginación, filtros, modal, tabla, documentación y entrega.
- `prompts/03-conversacion.md` — versión de los prompts de la conversación.
- `prompts/03-conversacion-original.md` — texto literal original para trazabilidad.
- `planes/01-arquitectura.md` — diseño y decisiones.
- `planes/02-verificacion.md` — evidencia de pruebas ejecutadas.

Los textos literales también quedaron registrados en `odd/tasks/catalogo-productos-upc.md` (L9, L12 y L14).
