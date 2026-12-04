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
| `GET /products` admin y manager | `200`, 116 productos |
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
| `pnpm test` (API) | 4 suites, 15 tests, todos pasan |

## Limitación conocida

La verificación del Front fue por build de producción y HTTP; no se ejecutó un navegador headless. El flujo de sesión y CRUD está cubierto por la API y por la lógica del cliente, pero la comprobación visual interactiva queda para la revisión manual en `http://localhost:3001`.
