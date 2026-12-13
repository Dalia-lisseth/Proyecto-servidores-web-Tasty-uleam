# Instrucciones del cliente web

El frontend React se integra con la API NestJS para autenticación, catálogo y operaciones de usuario. Ya no utiliza el almacenamiento local como fuente de datos principal.

## Producción

- Aplicación: https://tasty-uleam-web.onrender.com
- API configurada: https://tasty-uleam-api.onrender.com
- Documentación de la API: https://tasty-uleam-api.onrender.com/docs

## Desarrollo local

1. Desde esta carpeta, instala las dependencias:

   ```bash
   npm ci
   ```

2. Copia `.env.example` como `.env.local` y configura `VITE_API_URL`:

   ```env
   VITE_API_URL=http://localhost:3000
   ```

3. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

   Abre la URL que muestra Vite, normalmente `http://localhost:5173`.

Para desarrollo local, inicia también el backend y PostgreSQL siguiendo las instrucciones de [`../backend/README.md`](../backend/README.md).

## Validación

```bash
npm run build
npm run lint
```

Las capturas disponibles de producción y catálogo están en [`../backend/evidencias/etapa4/README.md`](../backend/evidencias/etapa4/README.md). Ese conjunto no incluye capturas específicas de registro o inicio de sesión exitosos, pedidos ni reservas; adjúntalas si esos flujos requieren evidencia visual individual.
