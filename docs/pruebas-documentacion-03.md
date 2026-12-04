# Pruebas, cobertura y documentación · Video 03

## Reproducir

Usa Node.js 24.12.0. Desde la raíz de ProyectoFinal ejecuta `npm ci`, `npm run db:migrate` y `npm run db:seed` para preparar el entorno con datos ficticios.

- `npm run test:cobertura` ejecuta la suite y muestra la cobertura de los archivos JavaScript de `src` que entraron en la medición.
- `npm start` sirve [Swagger UI](http://127.0.0.1:3000/docs/api/) y la [especificación OpenAPI](http://127.0.0.1:3000/openapi.json).
- `npm run docs:funciones` genera `docs/generados/funciones/index.html` a partir de los comentarios JSDoc, incluidas las entradas del servicio y del repositorio de reservas. El HTML generado está excluido de Git.

## Actividades y resultados

| Actividad | Resultado | Evidencia |
|---|---|---|
| Regresión y cobertura inicial | 17 aprobadas. Líneas 95.16 %, ramas 94.79 %, funciones 95.12 %. Las líneas que devuelven HTML 503 al fallar la lectura de una cita no se ejecutaban. | [01](evidencias/03-01-cobertura-inicial.txt) |
| Prueba del servicio y prueba HTTP del hueco | El servicio devolvió `ESPACIO_OCUPADO` con cero escrituras usando un doble de repositorio. Un fallo de lectura de confirmación devolvió HTML 503. Ambas pruebas protegieron comportamiento que ya existía. | [02](evidencias/03-02-rojo-catalogos.txt), [03](evidencias/03-03-verde-catalogos.txt) |
| TDD de catálogos | Cinco casos fallaron con las rutas todavía ausentes. Tras implementar `POST /pacientes/buscar` y `GET /medicos`, pasaron las 24 pruebas. | [02](evidencias/03-02-rojo-catalogos.txt), [03](evidencias/03-03-verde-catalogos.txt) |
| Verificación de ejemplos de OpenAPI | La primera ejecución del ejemplo de reserva devolvió 409 aun para la primera solicitud. La base de prueba se sembró a una fecha fija y el servicio tomó el reloj real. Al fijar ambos relojes, se confirmó la secuencia 201, 200 y 409 con la misma URL en la creación y el reintento. | [04](evidencias/03-04-ejemplo-fecha.txt), [05](evidencias/03-05-cobertura-final.txt) |
| Cobertura final | 25 aprobadas. Líneas 97.18 %, ramas 96.90 %, funciones 96.30 %. La ruta de confirmación ya ejecuta la rama de fallo de lectura. | [05](evidencias/03-05-cobertura-final.txt) |
| Documentación por API y por función | OpenAPI 3.0.3 describe cuatro operaciones. Swagger UI las muestra en Chrome. JSDoc generó HTML de tres módulos documentados. | [OpenAPI](openapi.json), [06](evidencias/03-06-jsdoc.txt), [07](evidencias/03-07-swagger.png) |

La cobertura corresponde a archivos JavaScript alcanzados por las pruebas. La comparación incluye archivos nuevos y el informe no ejecuta el recorrido en navegador ni mide cuánto del HTML, CSS o JavaScript del cliente se probó. La aserción de cero escrituras aporta evidencia directa que el porcentaje de cobertura no puede dar por sí mismo.

## Revisión crítica de la documentación generada

- **Contrato HTTP.** El agente preparó los parámetros, tipos y ejemplos de cuatro operaciones. Se comprobó con peticiones reales que una creación devuelve 201, un reintento 200 con la misma URL y una clave distinta para ese espacio 409 con `ESPACIO_OCUPADO`. La confirmación es HTML. En una base ya existente, el identificador de ejemplo puede apuntar a un horario pasado u ocupado. Por eso la especificación lo presenta como ilustrativo y pide seleccionar un espacio futuro disponible.
- **Funciones internas.** Se amplió la primera descripción genérica del retorno de `crearServicioReservas` para definir la operación `ReservarCita`, sus cuatro entradas, el resultado de dominio y el fallo de persistencia que traduce el enrutador. Se contrastó con las rutas y con la prueba unitaria del conflicto. El repositorio documenta que el éxito solo se entrega después del COMMIT. La búsqueda documenta la consulta inyectada y la propagación de errores.
- **Mantenimiento de ambas.** JSDoc extrae comentarios desde el código y Swagger renderiza el archivo OpenAPI versionado. Los dos formatos requieren revisión cuando cambia un contrato. La prueba HTTP protege los ejemplos que ejecuta, pero quedan combinaciones y ramas que no están cubiertas.

La búsqueda y la lista de médicos quedaron disponibles por API. Aún se debe conectar la pantalla de recepción y completar la selección del horario.
