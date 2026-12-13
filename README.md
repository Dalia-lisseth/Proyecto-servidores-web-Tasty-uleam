# Tasty Uleam

Aplicación universitaria de comidas con cliente React y API NestJS. El cliente consulta el catálogo desde PostgreSQL, autentica usuarios con JWT y permite a los administradores crear productos mediante la API.

## Arquitectura

```text
Navegador
  └── React + Vite + TypeScript + React Router
       ├── Contexto de sesión (JWT y rol)
       └── Cliente Fetch centralizado
             └── API NestJS (CORS, Swagger, validación y autorización)
                   └── PostgreSQL (TypeORM y migraciones)
```

En Docker Compose, Nginx sirve el cliente y reenvía `/api/*`, `/docs` y `/docs-json` a la API; el navegador solo necesita abrir el cliente.

## Inicio reproducible (Docker Compose)

Requisitos: Docker Desktop o Docker Engine con Docker Compose.

1. Copia `.env.example` como `.env`.
2. Cambia `DB_PASSWORD`, `JWT_SECRET` y `ADMIN_PASSWORD` por secretos propios; no publiques el `.env`.
3. Desde la raíz del repositorio ejecuta:

```bash
docker compose up --build
```

Direcciones locales:

| Componente | Dirección |
| --- | --- |
| Cliente web | http://localhost:8080 |
| API NestJS | http://localhost:3000 |
| Swagger desde el cliente | http://localhost:8080/docs |
| Swagger directo de la API | http://localhost:3000/docs |
| Salud de la API | http://localhost:3000/health |

Compose espera a que PostgreSQL esté saludable, ejecuta las migraciones y crea/promueve al administrador de forma idempotente al iniciar la API. El volumen `pgdata` conserva la base al reiniciar. Para detener los servicios sin borrar los datos: `docker compose down`.

El primer administrador usa `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env`. Los usuarios clientes se registran desde `/registro`.

## Flujos integrados para demostrar

1. Abre `http://localhost:8080/registro` y registra un cliente; el alta llega a `POST /usuarios`.
2. Inicia sesión en `/login`; la API devuelve un JWT, y el Context API conserva el token y rol al recargar la página.
3. Abre `/catalogo`; la colección y cada detalle consultan `GET /menu` y `GET /menu/:id`.
4. Inicia sesión como administrador con las credenciales del `.env`; el formulario del catálogo crea productos mediante `POST /menu`. La API permite esa escritura solo al rol `admin`.
5. Prueba errores: credenciales incorrectas muestran `401`; enviar datos inválidos muestra `400`; un cliente que intenta crear producto recibe `403`; un detalle inexistente muestra `404`.

## Desarrollo local sin contenedores

### API

```bash
cd backend
npm ci
# Configura backend/.env con las variables de backend/.env.example y PostgreSQL local.
npm run start:dev
```

### Cliente

```bash
cd frontend
npm ci
# Copia frontend/.env.example a frontend/.env.local.
npm run dev
```

El cliente de desarrollo queda en `http://localhost:5173` y usa `VITE_API_URL=http://localhost:3000`. CORS se configura en el backend con `CORS_ORIGINS`.

## Validación y CI

Desde `backend/`:

```bash
npm run build
npm run lint
npm test -- --runInBand
npm run test:e2e
```

Desde `frontend/`:

```bash
npm ci
npm run build
npm run lint
```

GitHub Actions ejecuta la compilación del cliente y, para el backend, compilación, lint, Jest unitario, E2E con PostgreSQL y construcción de imágenes Docker. El estado se consulta en la pestaña **Actions** del repositorio.

## Variables de entorno

Las variables del despliegue local están descritas en `.env.example`; las del backend también en `backend/.env.example`. `VITE_API_URL` es una variable de compilación pública del cliente, no debe contener secretos. En Docker Compose se configura como `/api` para usar el proxy Nginx. En desarrollo separado, usa `http://localhost:3000`.

Para un servicio publicado: establece `PUBLIC_API_URL` con la URL pública de la API, `CORS_ORIGINS` con los orígenes exactos del cliente y compila el cliente con `VITE_API_URL` igual a la URL pública de la API. Activa `DB_SSL=true` cuando el proveedor PostgreSQL requiera SSL. No se incluyen credenciales en el repositorio.

## Despliegue

La aplicación está desplegada en Render. El cliente y la API se publican como servicios separados:

| Componente | URL |
| --- | --- |
| Cliente web | https://tasty-uleam-web.onrender.com |
| API NestJS | https://tasty-uleam-api.onrender.com |
| Swagger | https://tasty-uleam-api.onrender.com/docs |
| Salud de la API | https://tasty-uleam-api.onrender.com/health |

El cliente se publica como Static Site desde `frontend/`, con `npm ci && npm run build`, directorio publicado `dist` y `VITE_API_URL` configurada con la URL de la API. Para que las rutas de React Router funcionen al abrirlas o recargarlas directamente, configura en **Redirects / Rewrites** la regla `/*` → `/index.html` con acción **Rewrite**.

La API se publica como servicio Docker desde `backend/`; Render asigna el puerto. Antes de iniciar la API, `docker-entrypoint.sh` ejecuta `init-db.js`, que aplica las migraciones pendientes y crea o promueve el administrador si está definida `ADMIN_PASSWORD`. PostgreSQL, CORS y las demás variables se configuran en Render sin guardar credenciales en el repositorio. Usa `DB_SSL=true` si la conexión a PostgreSQL del proveedor lo requiere.

Para probar endpoints protegidos en Swagger de producción, ejecuta `POST /usuarios/login`, copia `access_token` de la respuesta y úsalo en **Authorize** como token Bearer.

Las capturas disponibles de despliegue, salud de la API, Swagger, catálogo, creación de productos, errores `400`, `401`, `403` y `404`, CI y el PR están en [`backend/evidencias/etapa4/`](backend/evidencias/etapa4/). El índice indica qué acredita cada imagen. Aún no se incluyen capturas específicas de registro o inicio de sesión exitosos, pedidos ni reservas; adjúntalas si esos flujos requieren evidencia visual individual. En el plan gratuito de Render, los servicios pueden suspenderse por inactividad y tardar en responder al primer acceso.

## Responsabilidades del grupo

| Integrante | Responsabilidad / evidencia |
| --- | --- |
| Karla Andrade | Integración del cliente React: contexto de sesión y rol, cliente HTTP, catálogo/detalle y creación de productos contra la API. |
| Dayana Anchundia | Despliegue en Render (PostgreSQL, API Docker y cliente estático), configuración de variables/CORS, pruebas de flujos integrados y errores, actualización de README/CI y documentación final. |

Consulta [backend/README.md](backend/README.md) para contrato de la API, autenticación, roles, Swagger y pruebas.
