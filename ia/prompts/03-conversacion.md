# Prompts de la conversación (versión profesional)

> **Nota de fidelidad:** este documento presenta los prompts en un registro profesional y estructurado. El texto literal original, con su redacción y typos, se conserva en [`03-conversacion-original.md`](./03-conversacion-original.md) para trazabilidad. Las especificaciones completas están en `01-brief.md` y `02-evolucion.md`; los planes, en `../planes/`.

## Cómo leer este documento

- Cada sección resume una instrucción real del proyecto en formato de prompt profesional.
- No se añadieron requisitos: solo se mejoraron redacción, contexto y criterios de aceptación.
- El **Resultado** indica qué se entregó o decidió a partir de ese prompt.
- El texto original se mantiene en el archivo de fidelidad para auditoría.

## Mapa de fases

| Fase | Secciones | Enfoque |
|---|---|---|
| 1. Diagnóstico y decisiones | 1–3 | Alcance, stack, datos, auth y arranque |
| 2. Núcleo funcional y UI | 4–7 | Paginación, filtros, modal, componentes y arquitectura |
| 3. Refinamientos | 8–12 | Entrega, búsqueda, layout, prefetch, revisión y sesión |
| 4. Cierre y correcciones | 13–14 | Categorías de solo lectura, empty state y fechas UTC |
| 5. Mantenimiento | 15 | CSV dentro del repo y documentación profesional |

---

## 1. Diagnóstico inicial

**Rol:** Arquitecto de software senior especializado en aplicaciones full-stack.

**Objetivo:** Analizar el repositorio y el PDF de la prueba para identificar el alcance obligatorio, el stack no negociable y los criterios de evaluación.

**Restricciones:** no implementar todavía; priorizar HU-01 a HU-04; justificar las decisiones y los tradeoffs.

**Entregable:** diagnóstico, riesgos, propuesta de arquitectura y plan de implementación backend-first.

**Resultado:** se identificaron el stack, la calidad de los datos del CSV y el orden de implementación.

## 2. Decisiones de datos, autenticación y entorno

**Rol:** Arquitecto senior y revisor técnico del plan anterior.

**Objetivo:** Cerrar las decisiones de carga, estados del catálogo y autenticación antes de escribir código.

**Requisitos:** conservar todas las filas del CSV; distinguir registros correctos mediante estados; rellenar UPC cortos con `0` y proteger colisiones; evaluar CLI frente a endpoint; aplicar patrones sin duplicar lógica; explicar los riesgos del auth solicitado; confirmar accesos.

**Entregable:** estrategia de normalización, idempotencia, decisión CLI/endpoint, módulos/patrones y tabla de malas prácticas con mitigaciones.

**Resultado:** se definieron `ACTIVE`/`NEEDS_REVIEW`, índice único parcial, seed idempotente y la tabla de anti-patrones.

## 3. Arranque e infraestructura

**Rol:** Desarrollador senior responsable de una base reproducible.

**Objetivo:** Inicializar el proyecto en una carpeta nueva y preparar un entorno revisable con Docker.

**Requisitos:** incluir PostgreSQL, API y Front en `docker compose`; documentar decisiones y malas prácticas; hacer commits estratégicos; crear el repositorio público en `lodeharri`.

**Entregable:** estructura del monorepo, Docker funcional, documentación inicial y repositorio publicado.

**Resultado:** `productos-upc/` con `api/`, `web/`, `data/`, `ia/`, `odd/` y `docker compose up --build`.

## 4. Paginación, filtros, modal y componentes atómicos

**Rol:** Desarrollador full-stack senior evolucionando un catálogo funcional.

**Objetivo:** Mejorar escalabilidad y consistencia visual sin romper login, roles ni CRUD.

**Requisitos:** paginar de 30 en 30; filtrar por categoría y subcategoría; reemplazar `window.confirm` por un modal temático; crear componentes atómicos reutilizables; explicar idempotencia, arquitectura y anti-patrones.

**Entregable:** API paginada con `{ data, meta }`, filtros server-side, UI atómica, modal de borrado, tests y documentación.

**Resultado:** paginación, filtros, `Button`, `Table`, `PageHeader`, `Modal`, `ConfirmDialog` y explicación de arquitectura/decisiones.

## 5. Dudas de JWT, borrado por GET y estabilidad de la tabla

**Rol:** Arquitecto senior resolviendo dudas de seguridad y presentación.

**Objetivo:** Aclarar el manejo del JWT, ubicar el requisito de borrado por `GET` y estabilizar la tabla.

**Requisitos:** distinguir `JWT_SECRET` de `accessToken`; explicar de dónde obtiene el Front el token; citar la sección del PDF que exige el borrado por `GET`; fijar anchos de columna y evitar desbordes.

**Entregable:** explicación técnica, tabla con `table-layout: fixed` y columnas consistentes.

**Resultado:** tabla estable, UPC/encabezados completos y documentación del anti-patrón de borrado por `GET`.

## 6. Filtros con botón explícito y sin parpadeo

**Rol:** Desarrollador frontend senior optimizando llamadas y percepción de carga.

**Objetivo:** Evitar consultas por cada cambio de filtro y eliminar la sensación de recarga.

**Requisitos:** mantener filtros en borrador; aplicar solo con **Filtrar**; cachear subcategorías; mantener la tabla visible durante la carga; no recargar la página; sincronizar el estado aplicado con la URL.

**Entregable:** formulario de filtros con botón explícito, caché de subcategorías y tabla sin desmontar.

**Resultado:** 0 peticiones al cambiar selects, 1 al filtrar, tabla visible y sin recarga completa.

## 7. Documentación del porqué

**Rol:** Desarrollador senior documentando decisiones para un revisor.

**Objetivo:** Explicar el razonamiento de paginación, filtros server-side, botón explícito, caché y tabla sin parpadeo.

**Requisitos:** documentar el motivo de cada decisión; enlazar desde `ia/README.md` y el ODD; mantener el README como fuente principal.

**Entregable:** sección “Paginación, filtros y experiencia de uso” y trazabilidad en el ODD.

**Resultado:** README y documentación de IA actualizados con el porqué de cada decisión.

## 8. Entrega y prompts

**Rol:** Responsable de la entrega técnica.

**Objetivo:** Publicar el trabajo con un historial claro y completar la documentación de IA.

**Requisitos:** commits lógicos por API, Front y documentación; tests ejecutados; push a `lodeharri`; registrar los prompts utilizados.

**Entregable:** repositorio público actualizado y carpeta `ia/` completa.

**Resultado:** commits incrementales, push a `main` y prompts estructurados en `01-brief.md` y `02-evolucion.md`.

## 9. Búsqueda por nombre/UPC y barra compacta

**Rol:** Desarrollador full-stack con criterio de diseño de interfaz.

**Objetivo:** Añadir búsqueda por nombre y UPC sin llenar la barra de filtros de selects.

**Requisitos:** buscar por nombre con coincidencia parcial; buscar por UPC exacto o prefijo; aplicar con **Filtrar**; usar chips de categoría; mostrar subcategoría solo al elegir categoría; usar la skill `frontend-design`.

**Entregable:** endpoint `search`, barra compacta, chips de categoría y subcategoría condicional.

**Resultado:** `search`, chips, subcategoría condicional y smoke test sin peticiones al escribir.

## 10. Corrección de layout de filtros

**Rol:** Desarrollador frontend corrigiendo un defecto visual.

**Objetivo:** Alinear categoría, chips y subcategoría cuando aparece el select.

**Requisitos:** agrupar label + chips y label + select; alinear a la misma altura; igualar alturas; mantener responsive; evitar solapamientos.

**Entregable:** grupos horizontales alineados y captura de verificación.

**Resultado:** labels y controles alineados a 36px, sin solapamiento.

## 11. Ruido de peticiones de Next

**Rol:** Desarrollador frontend diagnosticando tráfico inesperado.

**Objetivo:** Distinguir el prefetch RSC de Next de las llamadas reales a la API y reducir el ruido.

**Requisitos:** identificar `_rsc`; desactivar `prefetch` en acciones de tabla y navegación no crítica; verificar idle sin peticiones; mantener la navegación bajo demanda.

**Entregable:** `prefetch={false}` en enlaces masivos y evidencia de idle.

**Resultado:** 0 prefetch de `edit` y 0 peticiones API en idle; clics siguen navegando.

## 12. Revisión de productos y sesión

**Rol:** Desarrollador full-stack responsable de datos sucios y control de acceso.

**Objetivo:** Gestionar los productos `NEEDS_REVIEW` y condicionar el catálogo a una sesión activa.

**Requisitos:** vista de revisión solo admin; ver/editar/eliminar; pasar a `ACTIVE` al corregir; `409` si el UPC sigue duplicado; persistir cambios; ocultar “Ver catálogo” sin sesión; redirigir acceso directo a login.

**Entregable:** toggle Catálogo/Revisión, motivos, edición/borrado, seed no destructivo y landing condicionada.

**Resultado:** 4 revisiones gestionables, persistencia tras reinicio, manager sin acceso y landing sin CTA de catálogo sin sesión.

## 13. Categorías de solo lectura y banner de sin resultados

**Rol:** Desarrollador full-stack revisando alcance y estados vacíos.

**Objetivo:** Dejar explícita la consulta de solo lectura de categorías/subcategorías y mejorar la UX cuando no hay resultados.

**Requisitos:** `GET /categories` y subcategorías para formularios/filtros; solo lectura; `EmptyState` con término/filtros y acción para limpiar; revisión vacía informativa; tests y documentación.

**Entregable:** endpoints documentados y probados, `EmptyState` y evidencia.

**Resultado:** categorías/subcategorías de solo lectura y banner de sin resultados verificado.

## 14. Consistencia de fechas UTC

**Rol:** Desarrollador full-stack diagnosticando un desfase de fechas.

**Objetivo:** Evitar que una fecha UTC cambie de día entre el formulario y la tabla.

**Requisitos:** no interpretar el input con la zona del navegador; capturar/mostrar UTC; verificar con `America/El_Salvador`; comparar valor guardado y mostrado; limpiar el producto de prueba.

**Entregable:** helpers UTC, formulario actualizado y verificación con timezone.

**Resultado:** `2026-12-02 23:30` se guarda y muestra igual, sin saltar al 03.

## 15. CSV dentro del repositorio y documentación profesional

**Rol:** Responsable de mantenibilidad y trazabilidad.

**Objetivo:** Mantener el CSV y los prompts dentro del repositorio, resolver el seed sin depender del cwd y mejorar la presentación de la evidencia.

**Requisitos:** confirmar `data/productos.csv` versionado; resolver desde `__dirname` con `CSV_PATH` como override; usar el mismo resolvedor en seed y `POST /load`; verificar local y Docker; separar prompts profesionales de los literales; no hacer commit hasta revisión.

**Entregable:** `resolveCatalogCsvPath()`, seed corregido, CSV versionado y prompts profesionales con archivo de fidelidad.

**Resultado:** seed resuelve `data/productos.csv` dentro del repo y `/data/productos.csv` en Docker; prompts reescritos en `03-conversacion.md` y originales en `03-conversacion-original.md`.
