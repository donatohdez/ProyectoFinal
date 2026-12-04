# Bitácora de implementación con IA

## Punto de partida

- **Solicitud del usuario:** «vamos con eso, me recomiendas pasar a codex?». La tarea de referencia fue aplicar el video 02a al caso de citas médicas y conservar evidencia para el informe técnico posterior.
- **Plan suministrado:** `PLAN.md`, commit inicial `23123a7`. Sus secciones 4 a 7 definen el stack, el árbol, las tablas, los hitos y las pruebas.
- **Agente:** Codex. Los encargos técnicos siguientes se formularon en la sesión a partir de la solicitud del usuario.

## Encargo 1 · Estructura y arranque

> Aplica las secciones 4 y 6 de PLAN.md. Prepara Node.js 24, Express, EJS y la estructura de pacientes, médicos, agenda y citas. Separa la configuración de Express del arranque. Sirve en GET / la primera pantalla de recepción con el panel de detalle. Comprueba la respuesta HTTP y documenta cómo se reproduce. Deja las consultas y la reserva para los siguientes encargos.

## Encargo 2 · Esquema y repositorios

> Aplica las secciones 5 y 7 de PLAN.md. Prepara la conexión SQLite, la migración inicial, la carga de datos ficticios y los repositorios parametrizados. Conserva el NSS como texto, usa espacios futuros en la demostración y aplica la unicidad por espacio y clave de operación. Comprueba la consulta de pacientes y agenda, la persistencia y el rechazo de un duplicado en la base de datos. Deja los servicios y las rutas del flujo para los siguientes hitos.

## Resultado frente al plan

| Punto previsto | Resultado obtenido |
|---|---|
| Pantalla inicial de recepción | Express respondió HTTP 200. La vista muestra el campo de NSS y el panel derecho. La acción de búsqueda se conectará en el hito 1. |
| Arquitectura y persistencia | La aplicación usa el stack acordado. SQLite crea las cinco tablas de dominio y registra las migraciones en una tabla técnica. |
| Catálogos y agenda | Las consultas recuperan el NSS con sus ceros iniciales, la ficha del médico y espacios futuros de 30 minutos dentro de consulta. |
| Prevención de duplicados | SQLite impide repetir el espacio o la clave de operación. La prueba comprueba estas restricciones en la capa de datos. El flujo HTTP de reserva, los reintentos y las solicitudes simultáneas se verificarán en su hito. |

La instalación inicial con `npm install --offline` devolvió `ENOTCACHED`. La instalación con acceso al registro generó `package-lock.json`. La primera prueba HTTP en el entorno restringido devolvió `listen EPERM`. La repetición con permiso para abrir un puerto local respondió correctamente.

## Evidencias

- [02a-01 · Prueba HTTP de la pantalla inicial](evidencias/02a-01-arranque.txt)
- [02a-02 · Migración, carga de demostración y ejecución de pruebas](evidencias/02a-02-datos.txt)

## Encargo 3 · Pantalla principal de recepción (Claude Code)

> Diseña e implementa la pantalla principal con identidad de clínica, NSS como primera acción, panel derecho reutilizable y estado real de la búsqueda, consultando Modern Web Guidance.

| Guía de Modern Web Guidance | Decisión concreta en el código |
|---|---|
| `responsive-design` | `--texto-h1: clamp(1.75rem, 1.2rem + 2vw, 2.5rem)` (mínimo y máximo en rem, razón menor a 2.5) y `min-block-size: 100dvh` en `body` en lugar de `vh`. |
| `forms` | `<search><form>` con `<label for>` visible, ayuda enlazada con `aria-describedby`, `inputmode="numeric"` sin `type="number"` (conserva ceros iniciales del NSS), `autocorrect="off"`, `font-size: max(1rem, 1em)`, controles de 48 px (52 px con `pointer: coarse`) y `:user-invalid` en lugar de `:invalid`. |
| `accessibility` | `:focus-visible` con contorno de 3 px y `outline-offset`; botón con `aria-disabled` (sigue enfocable) en lugar de `disabled`; región `role="status"` para el estado de la búsqueda; enlace de salto, `lang="es"`, título único, `<ol>` con `aria-current="step"` y estados con texto además de color. |

**Comprobaciones:** `npm test` 6/6; capturas headless a 1280 px y 500 px; HTTP 200 de vista, CSS y JS. Teclado y lector de pantalla quedan pendientes de revisión manual.

## Encargo 4 · TDD documentado (video 02b)

La solicitud del usuario fue «muy bien vamos con la implementacion de para esta asignación». Se tomaron como base los dos ejercicios acordados en el chat y el contrato HTTP del plan.

- **Reserva.** Se escribieron las pruebas HTTP de exclusividad, espacios que sí se pueden reservar, reintentos y errores de entrada. El primer resultado fue 6 aprobadas y 8 fallidas. Se agregó el servicio con transacción SQLite, se separó el enrutador y se reutilizó la regla de franjas. Verde y refactor terminaron con 14 aprobadas.
- **Confirmación.** Se añadieron pruebas de persistencia tras reabrir la base, un fallo provocado antes del commit y una cita inexistente. En rojo pasaron 14 y fallaron 3. Al implementar y extraer el detalle de recepción, verde y refactor terminaron con 17 aprobadas.
- **Revisión.** Se comprobó la separación de rutas, servicio, persistencia y vista. La guía `accessibility` de Modern Web Guidance orientó el destino del enlace de salto y el encabezado semántico del panel. La captura de Chrome se generó con SQLite temporal y datos ficticios.

El [registro técnico del 02b](tdd-02b.md) reúne los resultados y los límites de cada escenario para el informe.

## Encargo 5 · Pruebas, cobertura y documentación (video 03)

Se adaptaron las pruebas por capas de VetSync a Node.js y Express. Se midió la cobertura inicial y se protegieron el rechazo de un espacio ocupado en el servicio y el fallo de lectura de una cita en HTTP. Los catálogos de pacientes y médicos se incorporaron a partir de cinco pruebas en rojo.

El agente preparó OpenAPI y comentarios JSDoc. Se corrigió el reloj de los datos de prueba tras detectar que un ejemplo devolvía 409 por vencimiento y se precisó la documentación del retorno de la función de reserva. La [evidencia del video 03](pruebas-documentacion-03.md) registra los resultados.

## Videos 04 y 05 · Agentes, trabajo en ramas y recepción funcional

| Actividad | Aplicación en Registro de Citas Médicas |
|---|---|
| Reglas compartidas | AGENTS.md incorpora el flujo de ramas y la verificación de cambios de comportamiento. CLAUDE.md sigue apuntando al mismo contexto. |
| Planificación e implementación | Se definieron dos perfiles con herramientas distintas. Se redactó primero el [plan del cambio](evidencias/04-01-plan-recepcion.md) y después se implementó en la misma sesión de Codex. Los perfiles de Copilot quedan disponibles como configuración del repositorio. |
| Procedimiento reutilizable | [Verificar recepción](../.github/skills/verificar-recepcion/SKILL.md) registra el recorrido de comprobación. Se siguió con Chrome y una base aislada. Para la interfaz se aplicó validación de formularios después de intentar la búsqueda y se vinculó el mensaje al NSS durante el error. |
| Trabajo con Git | El historial de los avances anteriores se registró en develop. El cambio de recepción se trabajó en feature/recepcion-citas con develop como destino de revisión. |
| Pruebas y prototipo | [Dos pruebas en rojo](evidencias/05-01-pruebas-rojo.txt) mostraron que las nuevas rutas devolvían 404. [La regresión posterior](evidencias/05-02-pruebas-verde.txt) pasó 27 pruebas. [Chrome](evidencias/05-08-navegador.txt) comprobó reserva, conflicto, recuperación tras perder la respuesta, consultas tardías y diseño a 390 px. |

La prueba del conflicto en dos pestañas aporta evidencia de integración que una revisión de código por sí sola no da. La documentación de roles ayuda a reproducir el flujo, pero en esta sesión no se midió el costo de dos modelos ni se inició Copilot. El recorrido emplea catálogos ficticios y un reloj controlado para reproducir los mismos resultados.
