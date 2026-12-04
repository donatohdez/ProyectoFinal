# TDD documentado · Video 02b

El ejercicio adapta la regla de agenda de VetSync a espacios fijos de 30 minutos. El segundo ciclo usa un doble de prueba para verificar qué pasa cuando falla el guardado y cuándo se puede abrir la confirmación. El punto de partida fue el commit 3f7c9dd, con seis pruebas existentes. Se usaron Node.js 24.12.0, Express, EJS y SQLite temporal.

## Secuencia y evidencia

| Ejercicio | Rojo | Verde | Refactor |
|---|---|---|---|
| Reserva y exclusividad | [01](evidencias/02b-01-reserva-rojo.txt). Pasaron 6 y fallaron 8. Las solicitudes de las pruebas nuevas devolvieron 404 porque faltaba POST /citas. | [02](evidencias/02b-02-reserva-verde.txt). Pasaron 14. El servicio validó los datos y reservó con una transacción de SQLite. | [03](evidencias/02b-03-reserva-refactor.txt). Pasaron 14. Se separó el enrutador de Express y se compartió la regla de franjas con la carga de datos ficticios. |
| Confirmación y fallo de guardado | [04](evidencias/02b-04-confirmacion-rojo.txt). Pasaron 14 y fallaron 3. Faltaban la confirmación HTTP y el mensaje de cita inexistente. Las aserciones anteriores al fallo en T11 ya verificaban la reversión y la ausencia de URL tras el error de guardado. | [05](evidencias/02b-05-confirmacion-verde.txt). Pasaron 17. GET /citas/:id leyó la copia persistida y la presentó en el panel derecho. | [06](evidencias/02b-06-confirmacion-refactor.txt). Pasaron 17. Se extrajo el detalle a una vista parcial, se compartió la zona horaria y se comprobó si seguía activa la transacción antes de revertirla. |

Se ejecutó `npm test` en cada fase. Las aserciones de cada ciclo se mantuvieron durante su verde y su refactor. El archivo de pruebas del primer ciclo tenía SHA-256 `9c72d0a0473a528d258dbc0cdabab20ac24e2a480ed45f948d25df4b565282af`. Al añadir los tres escenarios del segundo ciclo, su SHA-256 quedó en `6102986781f7666fb55d84e2c2ebd7d074396053a65dc271e73f2f10c5957543` y se mantuvo hasta la ejecución final.

[Captura de la confirmación](evidencias/02b-07-confirmacion.png). Chrome mostró el panel con el resultado de una reserva real contra una base temporal. El paciente y la doctora son ficticios y la fecha corresponde al reloj controlado del ejercicio.

## Análisis crítico por escenario nuevo

| Escenario | Resultado observado y por qué importa | Alcance de la comprobación |
|---|---|---|
| T07 · Dos solicitudes por el mismo espacio | Dos solicitudes lanzadas juntas obtuvieron 201 y 409 en cualquier orden. Quedó una sola fila. Comprueba que la regla de exclusividad llega a la API. | Un proceso Express. La prueba no mide capacidad ni concurrencia entre varias instancias. |
| RCM-25 · Espacios consecutivos | Dos espacios contiguos del mismo médico dieron 201 y dos filas. El final de una cita no bloquea el siguiente espacio. | Dos espacios fijos de 30 minutos. El producto no admite duraciones libres. |
| T09 · Médicos distintos | La misma hora produjo dos reservas, una por médico. Evita bloquear toda la agenda por hora. | Dos médicos con franjas compatibles. |
| T08 · Reintento idéntico | La segunda solicitud devolvió 200 con la misma URL, aun después de iniciar el espacio. Se conservó una cita. | Repite el mismo cuerpo y clave con un reloj controlado, sin simular la pérdida efectiva de la conexión. |
| T13 · Clave reutilizada | Con la clave original y otro espacio se obtuvo 409. Se conservó el primer espacio y una sola fila. | La variante probada modifica el espacio. |
| T06 · Espacio de otro médico | Se devolvió 409 y no se guardó una cita. Así un identificador válido no se puede usar con el médico equivocado. | Se prueba la reserva mediante HTTP. |
| T06 · Inicio vencido o franja eliminada | En ambos casos hubo 409 y cero filas. Se confirmó el límite de inicio exacto y que una franja retirada invalida el espacio. | Usa un reloj fijo y un cambio en la franja de prueba. |
| Entrada inválida o paciente inexistente | Un ID con tipo incorrecto devolvió 400 y un paciente inexistente dio 404. No se escribió en SQLite. | Se comprobaron esas dos variantes de entrada. |
| T10 · Confirmación persistida | La confirmación devolvió 200 desde otra instancia de Express con el mismo archivo SQLite. El panel conservó nombre, NSS, médico, consultorio y hora originales aunque cambió el catálogo. | Prueba la reapertura del archivo y el HTML generado. No ejecuta todo el recorrido en navegador. |
| T11 · Fallo de guardado | Un doble llamó a la inserción e hizo fallar la operación antes de confirmar la transacción. Hubo 503, cero filas y ninguna URL de éxito. El reintento con la misma clave se guardó y pudo confirmarse. | El fallo está controlado. No representa todos los fallos de disco, red o infraestructura. |
| Confirmación inexistente | La respuesta fue 404 con retorno a recepción y sin mensaje de éxito. Ayuda a distinguir un enlace inválido de una cita guardada. | Comprueba el HTML de recuperación. |

## Revisión de responsabilidades

`app.js` conecta el enrutador con un servicio y un repositorio inyectables. `routes.js` traduce el resultado a HTTP y prepara los datos de presentación. `service.js` aplica reglas con un reloj inyectable y recibe operaciones del repositorio. Su único acceso a otro módulo es la regla compartida de horario en agenda. `repository-reservas.js` coordina las consultas de pacientes, médicos, agenda y citas dentro de una transacción. La vista parcial muestra los datos guardados.

Se aplicó la guía `accessibility` de Modern Web Guidance al usar un encabezado real para el detalle y un enlace de salto cuyo destino admite foco programático. Se revisó el resultado en Chrome de escritorio. El recorrido manual por teclado y con lector de pantalla sigue pendiente.

Los ejercicios cubren la reserva por API y su confirmación por URL. La búsqueda por NSS y la selección visual de médico y horario siguen siendo los siguientes hitos para unir el flujo desde recepción.
