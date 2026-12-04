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
| `pnpm test` (API) | 4 suites, 18 tests, todos pasan |

## Prueba de humo en navegador (Playwright)

| Caso | Resultado |
|---|---|
| Login admin | Redirige a `/products` |
| Listado | 30 filas; “116 productos · página 1 de 4” |
| Cambiar categoría/subcategoría sin Filtrar | 0 peticiones a `/products` |
| Pulsar Filtrar (BEB) | 1 petición; 30 filas; “38 productos · página 1 de 2” |
| Pulsar Filtrar (BEB-AGU) | 10 filas |
| Tabla durante la carga | Sigue visible; aparece “Actualizando…” |
| Sin recarga completa | `window.__noReload` persiste tras filtrar |
| Cache de subcategorías | 1 petición por categoría en la sesión |
| Limpiar filtros | Vuelve a 30 filas y 116 productos; URL sin filtros |
| Paginación con filtro | BEB página 2 → 8 filas |
| Botón Eliminar | Abre modal temático “Eliminar producto” |
| Cancelar modal | El modal se cierra sin borrar |
| Página 2 | 30 filas; botón “2” activo |
| Login manager | Sin “+ Nuevo producto” y sin botones de eliminar |
| Navegación directa a `?page=4` | La página sincroniza el estado con la URL |
| Tabla con y sin filtro | Anchos de columna idénticos; UPC y encabezados completos; acciones en una línea |
| Crear producto | `201`; mensaje “Producto creado correctamente” |
| UPC duplicado en el formulario | Bloqueado en el Front antes de enviar |
| Eliminar desde el modal | Confirmación real; fila desaparece |
| Estado final de la DB | 116 activos + 4 en revisión (sin residuos de la prueba) |

## Limitación conocida

La prueba de humo con Playwright se ejecutó fuera del repositorio y no está versionada en CI. El siguiente paso sería incorporarla al pipeline como test E2E.
