# Verificación ejecutada

## Carga del CSV

```text
Total filas:        120
Activas:            116
En revisión:          4
Categorías:           5
Subcategorías:       17
Segunda ejecución:   inserted 0 / updated 120
```

## API (Docker)

| Caso | Resultado |
|---|---|
| `GET /health` | `200` con `database: up` |
| Login admin/manager | `200` con `{ accessToken }` |
| Login sin `X-Jwt-Secret` | `400` |
| Usuario inexistente / contraseña incorrecta | `401` con mensaje diferenciado |
| `GET /products` sin token / token inválido | `401` |
| `GET /products?page=1&limit=30` | `200`, 30 filas, `total 116`, `totalPages 4` |
| `GET /products?page=4&limit=30` | `200`, 26 filas |
| `GET /products?categoryCode=BEB` | `200`, `total 38` |
| `GET /products?categoryCode=BEB&subCategoryCode=BEB-AGU` | `200`, `total 10` |
| `GET /products?subCategoryCode=LAC-LEC` | `200`, `total 11` |
| `GET /products?upcCode=795106933306` | `200`, `total 1` |
| `GET /products?page=0` / `limit=101` / UPC inválido | `400` |
| Manager con filtros | `200` |
| `POST /products` manager | `403` |
| `GET /products/:id/delete` manager | `403` |
| `POST` sin `categoryCode` | `400` |
| `POST` con UPC inválido | `400` |
| `POST` con subcategoría de otra categoría | `400` |
| `POST` válido | `201` |
| `POST` con UPC duplicado | `409` |
| `PUT` / `PATCH` | `200` |
| `GET /products/:id/delete` admin | `200` y luego `404` |
| `GET /categories` | `200`, BEB/LAC/LIM/PAN/SNK |
| `GET /categories/BEB/subcategories` | `200`, 4 subcategorías |

## Front y Docker

| Caso | Resultado |
|---|---|
| `docker compose up --build` | DB healthy, API healthy, Web up |
| `/`, `/login`, `/products`, `/products/new`, `/products/1`, `/products/1/edit` | `200` |
| CORS preflight de login | `204`; `X-Jwt-Secret` permitido |
| `pnpm test` (API) | 6 suites, 28 tests, todos pasan |
| Ruta del CSV | `resolveCatalogCsvPath()` apunta a `data/productos.csv` dentro del repo |
| Seed desde la raíz | `node api/dist/seed/seed.js` funciona sin leer fuera del repo |

## Prueba de humo en navegador (Playwright)

| Caso | Resultado |
|---|---|
| Login admin | Redirige a `/products` |
| Listado | 30 filas; “116 productos · página 1 de 4” |
| Escribir en el buscador sin Filtrar | 0 peticiones a `/products` |
| Buscar `leche` + Filtrar | 12 filas; URL `search=leche` |
| Buscar `778100` + Filtrar | 1 fila; UPC `778100434956` |
| Chip BEB | Subcategoría aparece; 0 peticiones a `/products` |
| Layout de filtros | Categoría y subcategoría alineadas; chips/select de 36px; hint sin solapamiento |
| Cambiar categoría/subcategoría sin Filtrar | 0 peticiones a `/products` |
| Pulsar Filtrar (BEB) | 1 petición; 30 filas; “38 productos · página 1 de 2” |
| Pulsar Filtrar (BEB-AGU) | 10 filas |
| Tabla durante la carga | Sigue visible; aparece “Actualizando…” |
| Sin recarga completa | `window.__noReload` persiste tras filtrar |
| Idle de 5 s | 0 peticiones nuevas a `/products`; 0 prefetch de `edit` |
| Prefetch de Next | Desactivado en acciones de tabla/navegación; solo queda el RSC de la navegación inicial |
| Cache de subcategorías | 1 petición por categoría en la sesión |
| Limpiar filtros | Vuelve a 30 filas y 116 productos; URL sin filtros |
| Paginación con filtro | BEB página 2 → 8 filas |
| Botón Eliminar | Abre modal temático “Eliminar producto” |
| Cancelar modal | El modal se cierra sin borrar |
| Página 2 | 30 filas; botón “2” activo |
| Login manager | Sin “+ Nuevo producto” y sin botones de eliminar |
| Landing sin sesión | “Ver catálogo” 0; “Iniciar sesión” 1 |
| Acceso directo a `/products` sin sesión | Redirige a `/login` |
| Admin `GET /products?status=NEEDS_REVIEW` | 4 filas con motivos; manager recibe `403` |
| Editar un producto en revisión | Nachos corregido → `ACTIVE`; revisión pasa a 3 |
| Eliminar un producto en revisión | Leche duplicada eliminada; revisión pasa a 2 |
| Persistencia tras reiniciar API | El borrado se mantiene (seed solo corre si la tabla está vacía) |
| Restauración explícita | `pnpm seed` devuelve 116 activos + 4 en revisión |
| Manager en revisión | Sin toggle en UI; `403` en API |
| Categorías (manager) | `200`, 5 categorías |
| Subcategorías BEB (manager) | `200`, 4 subcategorías |
| `POST /categories` | `404` (solo lectura) |
| Formulario de producto | Categoría y subcategoría se cargan desde la API |
| Fechas UTC | `America/El_Salvador`: `2026-12-02 23:30` se guarda y muestra igual, sin saltar al 03 |
| Búsqueda sin resultados | Banner con término/filtros y acción “Limpiar filtros” |
| Revisión vacía (mock) | Banner “No hay productos en revisión” + “Ver catálogo” |
| Navegación directa a `?page=4` | La página sincroniza el estado con la URL |
| Tabla con y sin filtro | Anchos de columna idénticos; UPC y encabezados completos; acciones en una línea |
| Crear producto | `201`; mensaje “Producto creado correctamente” |
| UPC duplicado en el formulario | Bloqueado en el Front antes de enviar |
| Eliminar desde el modal | Confirmación real; fila desaparece |
| Estado final de la DB | 116 activos + 4 en revisión (sin residuos de la prueba) |

## Limitación conocida

La prueba de humo con Playwright se ejecutó fuera del repositorio y no está versionada en CI. El siguiente paso sería incorporarla al pipeline como test E2E.
