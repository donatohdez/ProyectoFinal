# Módulo de citas

- `POST /citas` recibe JSON con `pacienteId`, `medicoId`, `espacioId` y `claveOperacion`. Devuelve 201 con `confirmacionUrl` al crear y 200 con esa misma URL al reintentar la operación. Los conflictos devuelven 409.
- `GET /citas/:id` presenta en recepción la información que quedó guardada. Una cita inexistente devuelve 404 y una lectura fallida devuelve 503.

El servicio aplica las reglas y el repositorio ejecuta las consultas y la transacción. El enrutador prepara las respuestas del navegador. Las [pruebas y evidencias del ejercicio 02b](../../../docs/tdd-02b.md) documentan los casos verificados.
