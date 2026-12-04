# Plan del cambio de recepción

La etapa de planificación revisó AGENTS.md, CONTEXTO.md, ESTADO.md, PLAN.md y las APIs del video 03. Alcance HU-01 a HU-08. Inicialmente solo hay UI sin búsqueda y APIs parciales.

1. En test/integration/api-catalogos.test.js, especificar la ficha del médico y la disponibilidad futura y libre por fecha de Hermosillo. Ejecutar antes de tocar rutas y confirmar el fallo.
2. En src/modules/medicos/routes.js y src/app.js, conectar dos rutas al repositorio existente de médicos y de espacios; preservar el contrato de búsqueda y reserva. Publicar los dos contratos en OpenAPI.
3. En recepción, conservar la vista y los estilos de inicio. Conectar NSS, selección de médico, fecha y espacio. Invalidar respuestas desplazadas. Preservar los datos elegidos y la clave cuando se desconoce el resultado del guardado.
4. Confirmar mediante la vista existente de la cita persistida. Probar dos pestañas con el mismo espacio en una base de demostración aislada, comprobar el aviso y la recarga de disponibilidad, y repetir npm test. Preparar la rama para revisión hacia develop.
