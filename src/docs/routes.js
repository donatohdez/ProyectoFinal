import express from 'express';
import { fileURLToPath } from 'node:url';
import swaggerUi from 'swagger-ui-dist';

const especificacion = fileURLToPath(new URL('../../docs/openapi.json', import.meta.url));

export function registrarDocumentacion(app) {
  app.get('/openapi.json', (_request, response) => response.sendFile(especificacion));
  app.get('/docs/api/swagger-initializer.js', (_request, response) => response.type('js').send(`
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '/openapi.json',
        dom_id: '#swagger-ui',
        validatorUrl: null,
        presets: [SwaggerUIBundle.presets.apis]
      });
    };
  `));
  app.use('/docs/api', express.static(swaggerUi.getAbsoluteFSPath()));
}
