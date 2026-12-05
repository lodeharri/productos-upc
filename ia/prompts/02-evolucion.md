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

---

## Prompt 9 — Búsqueda por nombre/UPC y barra de filtros compacta

**Rol:** Actúa como desarrollador full-stack con criterio de diseño de interfaz.

**Contexto:** La barra de filtros tiene buscador, categoría y subcategoría. Se quiere buscar por similitud de nombre y por UPC, sin llenar la interfaz de selects y sin disparar peticiones al cambiar controles.

**Objetivo:** Añadir búsqueda por nombre/UPC y rediseñar los filtros para que se vean compactos y claros.

**Requisitos:**
- Buscar por nombre de producto con coincidencia parcial case-insensitive.
- Buscar por UPC exacto o por prefijo numérico.
- Mantener la búsqueda en borrador hasta pulsar **Filtrar**.
- Reemplazar el select de categoría por chips, porque solo hay 5 categorías.
- Mostrar el select de subcategoría únicamente cuando se elige una categoría.
- No consultar productos al escribir, cambiar chip o cambiar subcategoría.
- Usar la skill `frontend-design` para la dirección visual.
- Verificar en navegador real que no hay peticiones innecesarias ni recarga.

**Criterio de aceptación:** búsqueda funcional por nombre y UPC, barra compacta, chips accesibles, subcategoría condicional, 0 peticiones hasta Filtrar y tests y smoke test actualizados.

---

## Prompt 10 — Corrección de alineación de filtros

**Rol:** Actúa como desarrollador frontend corrigiendo un defecto visual.

**Contexto:** Al seleccionar una categoría aparece el select de subcategoría y la fila de filtros se descuadra: el label queda arriba y el control rompe la alineación con los chips.

**Objetivo:** Mantener categoría y subcategoría en una fila estable, sin solapamientos ni saltos.

**Requisitos:**
- Agrupar label + chips de categoría y label + select de subcategoría.
- Alinear ambos grupos horizontalmente y a la misma altura.
- Igualar la altura de chips y select.
- Mantener el hint debajo, con separación.
- Conservar el comportamiento responsive.
- Verificar con captura y medición de posiciones.

**Criterio de aceptación:** labels y controles alineados, sin solapamiento, con la misma altura visual y sin romper el layout móvil.

---

## Prompt 11 — Ruido de red por prefetch de Next

**Rol:** Actúa como desarrollador frontend diagnosticando tráfico inesperado.

**Contexto:** Sin interactuar, la pestaña Network muestra decenas de peticiones `edit?_rsc=...` y chunks. El usuario sospecha que son llamadas a la API.

**Objetivo:** Confirmar el origen y eliminar el ruido innecesario sin romper la navegación.

**Requisitos:**
- Distinguir peticiones de la API (`localhost:3000`) de las rutas RSC de Next (`_rsc`).
- Confirmar que el prefetch de `<Link>` es el origen.
- Desactivar `prefetch` en acciones de tabla y navegación no crítica.
- Verificar que en idle no hay peticiones nuevas a la API ni prefetch de `edit`.
- Mantener la navegación al hacer clic.

**Criterio de aceptación:** idle limpio, sin prefetch masivo, navegación bajo demanda y explicación clara de que no era la API.

---

## Prompt 12 — Revisión de productos y landing con sesión

**Rol:** Actúa como desarrollador full-stack responsable de la administración de datos sucios.

**Contexto:** Existen 4 productos `NEEDS_REVIEW` que no aparecen en el catálogo y el usuario necesita verlos, corregirlos o eliminarlos. Además, la landing muestra “Ver catálogo” sin sesión y el acceso directo queda en “Cargando sesión…”.

**Objetivo:** Permitir la gestión de los productos en revisión sin exponerlos al manager y condicionar la entrada al catálogo a una sesión activa.

**Requisitos:**
- `GET /products?status=NEEDS_REVIEW` solo para admin.
- Detalle, edición y borrado de productos en revisión.
- Al corregir un producto, pasa a `ACTIVE`; si el UPC sigue duplicado, responder `409`.
- Mostrar los motivos (`warnings`) en la tabla y el detalle.
- Persistir ediciones/borrados: el seed de arranque solo siembra si la tabla está vacía.
- En la landing, “Ver catálogo” solo con sesión; sin sesión, solo “Iniciar sesión”.
- El acceso directo sin sesión debe redirigir a login sin quedar bloqueado en “Cargando sesión…”.
- Verificar todo en navegador y restaurar el seed al finalizar las pruebas.

**Criterio de aceptación:** admin puede ver/editar/eliminar los 4 registros, manager recibe `403` y no ve la vista, la landing no ofrece catálogo sin sesión y el acceso directo redirige correctamente.

---

## Prompt 13 — Categorías de solo lectura y banner de sin resultados

**Rol:** Actúa como desarrollador full-stack revisando el alcance del PDF y la UX de estados vacíos.

**Contexto:** El alcance incluye consulta de solo lectura de Categorías y Subcategorías para los formularios. Cuando una búsqueda no devuelve filas, solo se ve una tabla vacía poco informativa.

**Objetivo:** Dejar explícito el uso de los endpoints de solo lectura y agregar un banner útil para consultas sin resultados.

**Requisitos:**
- Confirmar `GET /categories` y `GET /categories/:code/subcategories` para formularios y filtros.
- Mantenerlos protegidos para admin y manager, sin endpoints de mutación.
- Agregar un `EmptyState` cuando la consulta devuelva 0 filas.
- Mostrar el término/filtros aplicados y una acción para limpiar.
- En revisión vacía, indicar que todo el catálogo está activo.
- Verificar endpoints, permisos y estados vacíos en navegador.
- Actualizar tests y documentación.

**Criterio de aceptación:** la consulta de solo lectura está documentada y probada, y una búsqueda sin resultados muestra un banner claro con acción.

---

## Prompt 14 — Consistencia de fechas UTC

**Rol:** Actúa como desarrollador full-stack diagnosticando un desfase de fechas.

**Contexto:** Al editar la fecha de modificación de un producto a `02/12/2026`, la tabla muestra `03/12/2026`. El formulario usa `datetime-local`, la API guarda UTC y la tabla muestra UTC.

**Objetivo:** Eliminar el salto de día y dejar una única convención de fechas.

**Requisitos:**
- Confirmar si el desfase viene de interpretar el input como hora local y convertirlo a UTC.
- Hacer que el formulario capture y muestre fechas en UTC, igual que la API y la tabla.
- No depender de la zona horaria del navegador.
- Verificar con una zona like `America/El_Salvador` (UTC-6).
- Probar crear y editar, comparando el valor guardado en la API y el mostrado en la tabla.
- Eliminar cualquier producto de prueba y dejar el seed intacto.

**Criterio de aceptación:** una fecha `2026-12-02 23:30` se guarda y se muestra como `2026-12-02 23:30`, sin saltar al día siguiente.

---

## Prompt 15 — CSV dentro del repositorio y documentación profesional

**Rol:** Actúa como responsable de mantenibilidad y trazabilidad del proyecto.

**Contexto:** El CSV debe ser parte del repositorio y el seed no debe resolverlo desde el cwd ni leer el paquete original. Además, el documento de conversación necesita una presentación más profesional.

**Objetivo:** Resolver el CSV desde una ruta estable dentro del repo y mejorar la legibilidad de los extractos de conversación.

**Requisitos:**
- Confirmar que `data/productos.csv` está versionado.
- Resolver la ruta desde `__dirname`, con `CSV_PATH` como override para Docker.
- Usar el mismo resolvedor en el seed y en `POST /load`.
- Verificar el seed desde `api`, desde la raíz y dentro del contenedor.
- Reorganizar `03-conversacion.md` con propósito, convenciones, mapa de fases e intenciones.
- Mantener las citas literales sin corregir typos.
- No hacer commit hasta revisión.

**Criterio de aceptación:** el seed funciona sin salir del repo, el contenedor usa `/data/productos.csv` y el documento de conversación es claro y profesional sin perder fidelidad.
