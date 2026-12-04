---
name: verificar-recepcion
description: Comprueba en el navegador el flujo de recepción y la exclusividad de horarios tras cambios a la interfaz, la agenda o la reserva.
---

# Verificar recepción

1. Usa una base SQLite de demostración aislada mediante RCM_DB_PATH. Ejecuta npm run db:migrate y npm run db:seed antes de arrancar con npm start. Usa los NSS ficticios del README.
2. Busca a un paciente, elige a un médico y comprueba nombre, especialidad, consultorio y franjas en el panel de detalle. Elige una fecha y un espacio libre.
3. Abre una segunda pestaña y selecciona el mismo espacio antes de confirmar. Confirma en la primera y revisa paciente, médico, consultorio, fecha y hora en el mismo panel. Recarga para comprobar que se recupera la confirmación.
4. Confirma la segunda operación y comprueba que el aviso indica que el espacio está ocupado, que la lista se actualiza y que conserva el paciente y el médico.
5. Ejecuta npm test. Registra los resultados observados y diferencia la comprobación en navegador de la regresión automatizada.
