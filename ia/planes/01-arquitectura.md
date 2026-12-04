# Plan de arquitectura

## Estructura

- `api/`: NestJS + Prisma. Módulos: `prisma`, `health`, `catalog-import`, `auth`, `products`, `categories`.
- `web/`: Next.js App Router. Cliente HTTP único, sesión en `localStorage`, UI por rol.
- `data/productos.csv`: fuente oficial.
- `docker-compose.yml`: DB + API + Front (+ Adminer opcional).

## Flujo de importación

1. Leer CSV línea por línea (se conserva el número de línea).
2. Reparar filas con columnas desplazadas.
3. Normalizar UPC, fechas y clasificación.
4. Marcar duplicados y colisiones de padding.
5. Persistir todas las filas con `status` y `rawData`.
6. Reportar métricas y advertencias.

## Persistencia

- `Category` 1—N `SubCategory` 1—N `Product`.
- `Product` con `sourceLine` único (idempotencia), `status`, `warnings`, `rawData`.
- Índice único parcial de UPC para `ACTIVE`.
- `User` con rol `admin`/`manager`.
- `ImportRun` con el resumen de cada carga.

## Seguridad (según contrato de la prueba)

- JWT HS256 firmado con el `X-Jwt-Secret` que envía el Front.
- Token sin expiración, con rol.
- GET: `Authorization: Bearer`; mutaciones: `token` en el body.
- Guards de autenticación y roles en la API.
