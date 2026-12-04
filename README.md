# Registro de Citas Médicas

Prototipo académico del caso de uso 5. Recepción identifica al paciente por NSS, muestra la ficha del médico y consulta sus horarios libres. Una vez guardada la cita, el panel derecho muestra la confirmación recuperada de SQLite.

## Arranque local

Se requiere Node.js 24. Con nvm, `nvm use` selecciona la versión fijada en `.nvmrc`.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm test
npm start
```

La pantalla abre en [http://127.0.0.1:3000](http://127.0.0.1:3000). Puedes elegir otro puerto con `PORT`. La base de datos se guarda en `data/recepcion.sqlite`. Si necesitas otra ubicación, usa `RCM_DB_PATH` en los comandos de datos.

Los NSS ficticios incluidos son `00000000001` y `00000000002`. La carga genera horarios futuros dentro de los próximos 14 días y se puede ejecutar de nuevo para preparar otra demostración. Para la demostración, elige una fecha hábil futura si el día de inicio ya no tiene horarios. Si cambias la ubicación de la base, usa el mismo `RCM_DB_PATH` para migrar, cargar datos y arrancar.

## Plan y seguimiento

- [Plan del proyecto](PLAN.md)
- [Estado compartido para Codex y Claude](docs/ia/ESTADO.md)
- [Bitácora de implementación y evidencias](docs/bitacora-ia.md)

## Pruebas y documentación del video 03

- Ejecuta `npm run test:cobertura` para ver la suite y sus métricas de líneas, ramas y funciones.
- Con `npm start`, abre [Swagger UI](http://127.0.0.1:3000/docs/api/) para consultar el contrato de las rutas implementadas.
- Ejecuta `npm run docs:funciones` y abre `docs/generados/funciones/index.html` para consultar los comentarios JSDoc generados.

El [registro del video 03](docs/pruebas-documentacion-03.md) incluye las ejecuciones y explica cómo interpretar la cobertura y verificar los ejemplos.
