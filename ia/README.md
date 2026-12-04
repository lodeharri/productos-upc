# Uso de Inteligencia Artificial

## Herramienta

- **OpenCode** (agente de código) con el modelo `deepseek/deepseek-flash`.

## Enfoque

La IA se usó como copiloto para:

1. Leer y analizar el PDF y el CSV, detectando anomalías de datos.
2. Proponer la arquitectura y las decisiones de normalización.
3. Generar el scaffolding, la lógica de importación y la documentación.
4. Revisar el código y ejecutar verificaciones (build, migraciones, seed, Docker).

El criterio humano se aplicó en las decisiones de negocio: conservar las 120 filas, usar estados `ACTIVE`/`NEEDS_REVIEW`, índice único parcial y documentar las malas prácticas exigidas por el enunciado.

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
| Guardar contraseñas legibles | **Aceptado por requisito** | El PDF exige que soporte pueda leerlas; se documenta el riesgo |
| JWT sin expiración y secreto en el Front | **Aceptado por requisito** | Es el contrato de la prueba; se documenta la mitigación real |

## Archivos

- `prompts/` — prompts relevantes utilizados.
- `planes/` — planes y diseños generados.
