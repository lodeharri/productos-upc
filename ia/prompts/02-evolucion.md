# Prompts de evolución y refinamiento

> **Nota de transparencia:** estos prompts son la versión estructurada de las instrucciones posteriores al primer plan. Conservan el alcance real y las decisiones tomadas. Los textos literales de L9, L12 y L14 están registrados en `odd/tasks/catalogo-productos-upc.md`; este archivo los organiza como especificaciones para dejar explícito el contexto, los objetivos y los criterios de aceptación.

---

## Prompt 4 — Paginación, filtros, modal y componentes atómicos

**Rol:** Actúa como desarrollador full-stack senior responsable de evolucionar un catálogo ya funcional.

**Contexto:** El catálogo tiene 116 productos activos, CRUD, autenticación y tests. El listado actual trae todos los productos y la UI no está estandarizada.

**Objetivo:** Mejorar la escalabilidad y la experiencia de uso sin romper el contrato existente.

**Requisitos:**
- Paginar el listado de productos de 30 en 30.
- Filtrar por categoría y subcategoría.
- Reemplazar el borrado con `window.confirm` por un modal temático y accesible.
- Crear componentes atómicos reutilizables para botones, tablas, títulos, campos, alertas, badges y paginación.
- Mantener el comportamiento actual de login, roles, CRUD y validaciones.
- Actualizar tests y documentación.

**Criterio de aceptación:** el listado responde con metadatos de paginación, los filtros funcionan, el modal permite cancelar/confirmar y no hay regresiones en los flujos existentes.

---

## Prompt 5 — Aclaraciones de seguridad y estabilidad de la tabla

**Rol:** Actúa como arquitecto senior explicando decisiones y corrigiendo un problema de presentación.

**Contexto:** Hay dudas sobre el manejo real del JWT, la ubicación exacta del requisito de borrado por `GET` y la tabla de productos cambia de ancho según el filtro.

**Objetivo:**
- Explicar la diferencia entre el secreto JWT (backend) y el access token (frontend), y de dónde obtiene el Front el token.
- Confirmar en qué sección del PDF se pide el borrado por `GET`.
- Estabilizar la tabla para que las columnas no cambien de tamaño al filtrar.

**Criterio de aceptación:** la explicación distingue secreto de token, la referencia al PDF es exacta y la tabla mantiene anchos consistentes con UPC, encabezados y acciones legibles.

---

## Prompt 6 — Filtros con botón explícito y sin parpadeo

**Rol:** Actúa como desarrollador frontend senior optimizando llamadas y percepción de carga.

**Contexto:** Cambiar categoría o subcategoría dispara consultas de productos y la tabla se desmonta durante la carga, lo que se percibe como una recarga.

**Objetivo:** Permitir seleccionar filtros sin consultar hasta que el usuario lo decida y eliminar el parpadeo.

**Requisitos:**
- Mantener categoría y subcategoría en estado “borrador”.
- Aplicar los filtros solo con el botón **Filtrar**.
- Evitar peticiones de productos al cambiar los selects.
- Cachear las subcategorías por categoría.
- Mantener la tabla visible durante la carga con un indicador discreto.
- No recargar la página; sincronizar el estado aplicado con la URL.
- Verificar con navegador real que no hay peticiones innecesarias ni recarga.

**Criterio de aceptación:** 0 peticiones a `/products` al cambiar selects, 1 al pulsar Filtrar, tabla visible durante la carga y estado compartible por URL.

---

## Prompt 7 — Documentación del porqué

**Rol:** Actúa como desarrollador senior documentando decisiones para otra persona que revisará la prueba.

**Contexto:** La implementación ya funciona, pero falta explicar por qué se eligió paginar, filtrar en el servidor, usar un botón explícito, cachear subcategorías y mantener la tabla montada.

**Objetivo:** Dejar documentado el razonamiento técnico, no solo el qué.

**Requisitos:**
- Explicar paginación como protección ante crecimiento del catálogo.
- Explicar por qué los filtros son server-side y no client-side.
- Explicar el botón Filtrar como reducción de llamadas innecesarias.
- Explicar la caché de subcategorías.
- Explicar la tabla sin desmontar y la URL como estado.
- Enlazar la explicación desde `ia/README.md` y el ODD.

**Criterio de aceptación:** cualquier revisor puede entender la decisión y su motivo sin leer el código.

---

## Prompt 8 — Entrega

**Rol:** Actúa como responsable de la entrega técnica.

**Objetivo:** Publicar el trabajo con un historial claro.

**Requisitos:**
- Crear commits lógicos y separados por API, Front y documentación.
- Ejecutar tests y verificar el estado del proyecto.
- Subir la rama `main` al repositorio público de `lodeharri`.
- No mezclar cambios no relacionados en un mismo commit.

**Criterio de aceptación:** repositorio público actualizado, historial legible y árbol de trabajo limpio.
