# Prompts de trabajo

> **Nota de transparencia:** estos prompts son la versión estructurada y profesionalizada de las instrucciones entregadas al agente durante la prueba. Conservan el alcance, las restricciones y las decisiones originales; se reorganizaron para explicitar rol, contexto, objetivos, entregables y criterios de aceptación. No se añadieron requisitos nuevos.

---

## Prompt 1 — Diagnóstico técnico y propuesta de arquitectura

**Rol:** Actúa como arquitecto de software senior especializado en aplicaciones full-stack con NestJS, Next.js y PostgreSQL.

**Contexto:** En el repositorio hay un paquete de prueba técnica compuesto por un PDF con las instrucciones, un archivo `data/productos.csv`, un `docker-compose.yml` para PostgreSQL 16, un `.env.example` y un `README.md`. La prueba exige un stack específico y un uso de IA documentado.

**Objetivo:** Analizar el repositorio y el PDF, identificar el alcance obligatorio, las restricciones tecnológicas y los criterios de evaluación. A partir de ese análisis, proponer un plan de implementación que comience por el backend y que respete las decisiones y tecnologías exigidas.

**Restricciones:**
- No implementar código todavía; primero entregar diagnóstico y propuesta.
- Mantener el stack obligatorio: NestJS, Next.js/React y PostgreSQL.
- Priorizar las historias obligatorias (HU-01 a HU-04) sobre los extras.
- Explicar las decisiones con su justificación técnica y, cuando exista una alternativa razonable, indicar el trade-off.

**Entregable esperado:**
1. Resumen del alcance y de los criterios de evaluación.
2. Riesgos técnicos detectados, incluida la calidad de los datos del CSV.
3. Propuesta de arquitectura y orden de implementación.
4. Decisiones pendientes que requieran validación del negocio.

**Criterio de aceptación:** la propuesta debe permitir iniciar la implementación sin ambigüedades, dejando explícitos el modelo de datos, los módulos del backend, la estrategia de autenticación y el flujo de carga del CSV.

---

## Prompt 2 — Decisiones de datos, seguridad y calidad

**Rol:** Actúa como arquitecto senior y revisor técnico del plan anterior.

**Contexto:** El CSV contiene 120 filas y anomalías deliberadas: UPC duplicados, formatos inválidos, campos vacíos, fechas no ISO y una fila con columnas desplazadas. El enunciado también exige un esquema de autenticación con decisiones que se apartan de las prácticas habituales.

**Objetivo:** Cerrar las decisiones de implementación antes de escribir código, asegurando que la carga sea completa, idempotente y auditable, y que la arquitectura sea fácil de entender y sin duplicación de lógica.

**Restricciones y decisiones a validar:**
- La carga debe conservar **todas** las filas del CSV; no se permite descartar registros.
- Usar un estado para distinguir los registros correctos de los que requieren revisión.
- Rellenar con `0` a la izquierda los UPC numéricos de menos de 12 dígitos, con protección frente a colisiones.
- Confirmar si la carga inicial debe exponerse como endpoint o resolverse con un comando CLI.
- Aplicar patrones de diseño y una separación de capas clara, evitando duplicar lógica entre la CLI, el endpoint y el frontend.
- Explicar de forma breve por qué el esquema de autenticación solicitado es riesgoso y cómo se resolvería en un sistema real.
- Confirmar el acceso a la cuenta de GitHub indicada y el proveedor/modelo de IA activo.
- No escribir código en esta fase; entregar decisiones, justificación y riesgos.

**Entregable esperado:**
1. Estrategia de normalización y estados del catálogo.
2. Diseño de idempotencia y del reporte de carga.
3. Decisión sobre CLI frente a endpoint, con justificación.
4. Arquitectura de módulos y patrones aplicables.
5. Tabla de malas prácticas exigidas por el enunciado y su mitigación real.
6. Confirmación de accesos y del modelo de IA.

**Criterio de aceptación:** cada decisión debe tener una justificación técnica y un impacto explícito en el modelo de datos, la API o la experiencia del usuario.

---

## Prompt 3 — Implementación de la base, Docker y repositorio

**Rol:** Actúa como desarrollador senior responsable de dejar una base funcional, reproducible y revisable.

**Contexto:** Las decisiones de arquitectura y datos ya fueron aprobadas. Es momento de inicializar el proyecto en una carpeta nueva y preparar el entorno de revisión.

**Objetivo:** Crear la estructura del repositorio, implementar la base del backend y del frontend, y dejar un entorno Docker que permita revisar la solución con un solo comando.

**Restricciones:**
- Crear una carpeta nueva como raíz del proyecto.
- Incluir un `docker-compose.yml` que levante PostgreSQL, la API y el Front de forma sencilla.
- Documentar cada decisión importante y, en particular, las malas prácticas que exige el documento y cómo se mitigarían en producción.
- Realizar commits estratégicos e incrementales, sin fragmentar en exceso ni acumular todo en un único commit.
- Crear el repositorio público obligatorio en la cuenta de GitHub indicada.
- Mantener la trazabilidad entre requisitos, tareas, commits y verificación.

**Entregable esperado:**
1. Repositorio inicializado con `api/`, `web/`, `data/`, `ia/` y documentación.
2. `docker compose up --build` funcional para DB, API y Front.
3. Backend con modelo de datos, migraciones, carga idempotente, autenticación y CRUD.
4. Frontend con login, listado, detalle y formulario de productos.
5. Tests y verificación de los flujos principales.
6. Repositorio público con historial de commits y URL de entrega.

**Criterio de aceptación:** el evaluador debe poder levantar el proyecto con un comando, iniciar sesión con las credenciales documentadas, consultar el catálogo y ejecutar el CRUD según el rol, sin configuración manual adicional.
