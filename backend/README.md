# Backend Tasty Uleam

API REST desarrollada con NestJS para administrar el menú, usuarios, pedidos y reservas de Tasty Uleam. Los recursos `MenuItem`, `Usuario`, `Pedido` y `Reserva` se persisten en PostgreSQL mediante TypeORM.

## 1. Definición del proyecto

Tasty Uleam centraliza la oferta de alimentos de sus sedes universitarias. La API permite administrar los productos del menú, los usuarios, los pedidos que realizan y las reservas que registran, conservando todo aunque la aplicación se reinicie.

### Usuarios previstos

- Clientes que consultan productos, sedes, realizan pedidos y hacen reservas.
- Personal administrador que gestiona el menú.
- Equipo del proyecto que conectará esta API con el frontend.

### Entidades

```mermaid
erDiagram
    USUARIO {
        int id PK
        string nombre
        string apellido
        string email UK
        string telefono
        string password
        boolean activo
    }
    MENU_ITEM {
        int id PK
        string nombre
        decimal precio
        string categoria
        string sede
        string descripcion
    }
    PEDIDO {
        int id PK
        date fecha
        string sede
        decimal total
        string estado
        int usuarioId FK
    }
    RESERVA {
        int id PK
        string nombre
        string email
        date fechaReserva
        string sede
        string estado
        int usuarioId FK
    }
    PEDIDO_ITEM {
        int pedidoId PK, FK
        int menuItemId PK, FK
    }
    USUARIO ||--o{ PEDIDO : realiza
    USUARIO ||--o{ RESERVA : registra
    PEDIDO ||--o{ PEDIDO_ITEM : contiene
    MENU_ITEM ||--o{ PEDIDO_ITEM : incluye
```

En esta etapa están implementadas las cuatro entidades: `Usuario`, `MenuItem`, `Pedido` y `Reserva`, con sus relaciones (un pedido pertenece a un usuario e incluye varios productos del menú; una reserva puede asociarse opcionalmente a un usuario registrado).

### Requisitos técnicos cubiertos

| Requisito | Implementación y evidencia |
| --- | --- |
| Continuidad | Se conservan el recurso principal `MenuItem`, sus DTOs y sus endpoints CRUD, junto con los módulos de usuarios, pedidos y reservas. |
| Modelo relacional | `Pedido` se relaciona con `Usuario` y `MenuItem`; `Reserva` se relaciona opcionalmente con `Usuario`; las claves foráneas están definidas en la migración inicial. |
| CRUD relacionado | Pedidos y reservas tienen CRUD validado; la creación de pedidos asocia un usuario y varios productos mediante IDs relacionados. |
| Consultas | `GET /menu` admite búsqueda, filtros, paginación y ordenamiento, y devuelve metadatos de paginación. |
| Migraciones y configuración | `synchronize: false`, configuración mediante variables de entorno y migraciones versionadas ejecutables con TypeORM. |
| Autenticación | Registro con contraseña cifrada mediante `bcryptjs`, login y emisión de JWT; la contraseña no se devuelve. |
| Rutas protegidas | `POST`, `PATCH` y `DELETE` de `/pedidos` exigen un token Bearer válido y devuelven `401` sin autenticación. |

### Claves foráneas y reglas de borrado

  Las claves foráneas se crean mediante la migración versionada `CreateInitialSchema1760092800000`:

  | Tabla y columna | Referencia | Regla al eliminar el registro relacionado |
  | --- | --- | --- |
  | `pedidos.usuarioId` | `usuarios.id` | `CASCADE`: elimina los pedidos del usuario. |
  | `reservas.usuarioId` | `usuarios.id` | `SET NULL`: conserva la reserva sin usuario asociado. |
  | `pedido_items.pedidoId` | `pedidos.id` | `CASCADE`: elimina las filas de la tabla intermedia. |
  | `pedido_items.menuItemId` | `menu_items.id` | `CASCADE`: elimina la relación del producto con los pedidos. |

  `pedido_items` utiliza una clave primaria compuesta por `pedidoId` y `menuItemId`, evitando duplicar la misma relación entre un pedido y un producto. La aplicación mantiene `synchronize: false`; estas restricciones se gestionan exclusivamente mediante migraciones.

## 2. Arquitectura NestJS

Cada recurso se organiza en módulo, controlador, servicio, DTO y entidad:

```text
src/
├── menu/
│   ├── dto/
│   ├── entities/
│   ├── menu.controller.ts
│   ├── menu.module.ts
│   └── menu.service.ts
├── usuarios/
│   ├── dto/
│   ├── entities/
│   ├── usuarios.controller.ts
│   ├── usuarios.module.ts
│   └── usuarios.service.ts
├── auth/
│   ├── auth.module.ts
│   └── jwt-auth.guard.ts
├── database/
│   ├── data-source.ts
│   └── migrations/
│       └── 1760092800000-CreateInitialSchema.ts
├── pedidos/
│   ├── dto/
│   ├── entities/
│   ├── pedidos.controller.ts
│   ├── pedidos.module.ts
│   └── pedidos.service.ts
└── reservas/
    ├── dto/
    ├── entities/
    ├── reservas.controller.ts
    ├── reservas.module.ts
    └── reservas.service.ts
```

Los controladores reciben las peticiones HTTP y delegan validación, reglas y persistencia a los servicios.

## Instalación

Requisitos: Node.js 18 o superior y PostgreSQL.

```bash
npm ci
```

Copia el archivo de variables. Para desarrollo se puede usar `.env.development`; si no existe, se utiliza `.env`:

```bash
copy .env.example .env
```

Configura `.env` con valores locales:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=tu_clave_local
DB_NAME=tasty_uleam
JWT_SECRET=una_clave_larga_y_aleatoria
DB_MIGRATIONS_RUN=false
```

`JWT_SECRET` es obligatorio para iniciar la autenticación. `DB_MIGRATIONS_RUN` controla si NestJS ejecuta automáticamente las migraciones al arrancar; se recomienda mantenerlo en `false` y ejecutarlas explícitamente. No publiques `.env` ni credenciales reales.

## Migraciones y configuración

La aplicación no utiliza `synchronize`; el esquema de PostgreSQL se modifica únicamente mediante migraciones versionadas. La migración inicial crea las tablas `usuarios`, `menu_items`, `pedidos`, `reservas` y `pedido_items`, incluyendo sus claves foráneas.

Desde la carpeta `backend`, ejecuta las migraciones antes de iniciar la API:

```bash
npm run migration:run
npm run start:dev
```

Comandos disponibles:

```bash
npm run migration:show
npm run migration:revert
npm run migration:generate -- src/database/migrations/NombreDelCambio
```

Las migraciones nuevas deben revisarse antes de ejecutarse y mantenerse dentro de `src/database/migrations`. En desarrollo local, ejecútalas con `npm run migration:run` antes de iniciar la API. En el despliegue Docker, `docker-entrypoint.sh` ejecuta `init-db.js` antes de iniciar la API: aplica las migraciones pendientes y, si `ADMIN_PASSWORD` está definida, crea o promueve al administrador de forma idempotente. No es necesario ejecutar `migration:run` como un paso separado en Render cuando se usa esta imagen.

## Ejecución

```bash
npm run start:dev
```

La API inicia en `http://localhost:3000`.

## Validación y errores

La aplicación activa `ValidationPipe` global con:

- `transform: true`
- `whitelist: true`
- `forbidNonWhitelisted: true`

Los servicios devuelven `404 Not Found` cuando no encuentran un registro y `400 Bad Request` ante datos inválidos. El correo duplicado de usuario devuelve `409 Conflict`.

### Formato estándar de errores (Etapa 3)

Un filtro global (`src/common/filters/all-exceptions.filter.ts`) da el mismo formato a todos los errores:

```json
{
  "statusCode": 403,
  "error": "Forbidden",
  "message": "No tienes permisos para realizar esta operación",
  "path": "/menu",
  "timestamp": "2026-11-22T15:04:05.000Z"
}
```

- `message` es un arreglo cuando falla la validación de DTOs.
- Los errores esperados (`HttpException`, validación, guards) conservan su código HTTP.
- Una violación de unicidad de PostgreSQL (`23505`) se responde como `409`.
- Un error de programación se responde como `500` con un mensaje genérico, pero **se registra con su stack completo** en el log del servidor; el filtro no oculta fallos.

## Autenticación JWT

El inicio de sesión valida la contraseña con `bcryptjs` y devuelve un token JWT con una vigencia de un día. Para las rutas protegidas se debe enviar:

```http
Authorization: Bearer <access_token>
```

El payload del token es `{ sub, email, rol }`. Los tokens emitidos antes de la Etapa 3 no traen `rol`, por lo que hay que volver a iniciar sesión.

## Autorización por roles (Etapa 3)

Hay dos roles: `admin` y `cliente`. Cada operación sensible lo declara con `@Roles(...)` y lo hace cumplir `RolesGuard`, siempre después de `JwtAuthGuard`:

```ts
@Post()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
create(...) {}
```

- El registro público (`POST /usuarios`) **siempre crea clientes**; el DTO no acepta `rol`.
- El administrador se crea con `npm run seed:admin` (usa `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env`).
- **Recursos propios:** un cliente solo ve, modifica o elimina sus propios pedidos, reservas y su propia cuenta. El admin opera sobre todos.
- **Reglas de negocio:** un cliente solo crea pedidos a su nombre y siempre en estado `pendiente`; solo puede modificar/eliminar pedidos `pendiente`; solo puede cambiar el estado a `cancelado` (pedido) o `cancelada` (reserva).

### Matriz de roles

| Recurso | Operación | Público | Cliente | Admin |
| --- | --- | :-: | :-: | :-: |
| Usuarios | `POST /usuarios`, `POST /usuarios/login` | ✅ | ✅ | ✅ |
| Usuarios | `GET /usuarios` | ❌ | ❌ | ✅ |
| Usuarios | `GET`, `PATCH`, `DELETE /usuarios/:id` | ❌ | Solo la propia | ✅ |
| Menú | `GET /menu`, `GET /menu/:id` | ✅ | ✅ | ✅ |
| Menú | `POST`, `PATCH`, `DELETE /menu` | ❌ | ❌ | ✅ |
| Pedidos | `POST /pedidos` | ❌ | A su nombre | ✅ |
| Pedidos | `GET /pedidos` | ❌ | ❌ | ✅ |
| Pedidos | `GET /pedidos/mios` | ❌ | ✅ | ✅ |
| Pedidos | `GET`, `PATCH`, `DELETE /pedidos/:id` | ❌ | Solo propios (con reglas de estado) | ✅ |
| Reservas | `POST /reservas` | ✅ | ✅ | ✅ |
| Reservas | `GET /reservas` | ❌ | ❌ | ✅ |
| Reservas | `GET /reservas/mias` | ❌ | ✅ | ✅ |
| Reservas | `GET`, `PATCH`, `DELETE /reservas/:id` | ❌ | Solo propias (las anónimas, solo admin) | ✅ |

`POST /reservas` permite reservas anónimas sin `usuarioId`. Si se incluye `usuarioId`, debe enviarse un JWT y un cliente solo puede asociar su propia cuenta; el admin puede asociarla a cualquier usuario.

Respuestas: `401` sin token o con token inválido en rutas protegidas; `403` con token válido pero sin permiso o sobre un recurso ajeno.

## Documentación Swagger

La documentación OpenAPI local está en **`http://localhost:3000/docs`** y la de producción en **https://tasty-uleam-api.onrender.com/docs**. Para probar rutas protegidas, ejecuta `POST /usuarios/login`, copia el `access_token` de la respuesta y úsalo en **Authorize** como token Bearer.

## Endpoints de menú

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/menu` | Busca, filtra, ordena y pagina los productos |
| GET | `/menu/:id` | Consulta un producto |
| POST | `/menu` | Crea un producto |
| PATCH | `/menu/:id` | Actualiza parcialmente un producto |
| DELETE | `/menu/:id` | Elimina un producto |

### Consultas del menú

`GET /menu` acepta los siguientes query params. Todos son opcionales:

| Parámetro | Tipo | Valor por defecto | Descripción |
| --- | --- | --- | --- |
| `search` | string | Sin filtro | Busca en nombre, categoría y descripción. |
| `categoria` | string | Sin filtro | Filtra por categoría. |
| `sede` | string | Sin filtro | Filtra por sede. |
| `minPrecio` | number >= 0 | Sin límite | Precio mínimo incluido. |
| `maxPrecio` | number >= 0 | Sin límite | Precio máximo incluido. |
| `page` | integer >= 1 | `1` | Número de página. |
| `limit` | integer entre 1 y 100 | `10` | Cantidad de resultados por página. |
| `sortBy` | `id`, `nombre`, `precio`, `categoria`, `sede` | `id` | Campo de ordenamiento. |
| `order` | `ASC` o `DESC` | `ASC` | Dirección del ordenamiento. |

Los query params inválidos devuelven `400 Bad Request`. Si `minPrecio` es mayor que `maxPrecio`, también se devuelve `400`.

Ejemplo:

```http
GET http://localhost:3000/menu?search=hamburguesa&sede=Manta&minPrecio=5&page=1&limit=5&sortBy=precio&order=DESC
```

La respuesta incluye los productos de la página y metadatos de paginación:

```json
{
  "data": [
    {
      "id": 1,
      "nombre": "Hamburguesa Tasty",
      "precio": 5.99,
      "categoria": "Hamburguesas",
      "sede": "Manta"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 5,
    "total": 12,
    "totalPages": 3,
    "hasNext": true,
    "hasPrevious": false
  }
}
```

### Ejemplo de creación

```http
POST http://localhost:3000/menu
Content-Type: application/json
```

```json
{
  "nombre": "Hamburguesa Tasty",
  "precio": 5.99,
  "categoria": "Hamburguesas",
  "sede": "Manta",
  "descripcion": "Hamburguesa con carne, queso y vegetales",
  "ingredientes": "Carne, queso, lechuga y tomate",
  "imagen": "hamburguesa.jpg"
}
```

## Endpoints de usuarios

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/usuarios` | Registra un usuario |
| POST | `/usuarios/login` | Valida email y contraseña; devuelve un token JWT |
| GET | `/usuarios` | Lista usuarios (solo admin) |
| GET | `/usuarios/:id` | Consulta un usuario (admin o la propia cuenta) |
| PATCH | `/usuarios/:id` | Actualiza parcialmente un usuario (admin o la propia cuenta) |
| DELETE | `/usuarios/:id` | Elimina un usuario (admin o la propia cuenta) |

Las contraseñas se almacenan con `bcryptjs` y no se incluyen en las respuestas.

### Ejemplo de inicio de sesión

```http
POST http://localhost:3000/usuarios/login
Content-Type: application/json
```

```json
{
  "email": "karla@ejemplo.com",
  "password": "clave-segura"
}
```

La respuesta incluye `access_token` y los datos públicos del usuario.

## Endpoints de pedidos

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/pedidos` | Crea un pedido (JWT; calcula el total según los productos incluidos) |
| GET | `/pedidos` | Lista todos los pedidos (solo admin) |
| GET | `/pedidos/mios` | Lista los pedidos del usuario autenticado |
| GET | `/pedidos/:id` | Consulta un pedido (admin o su dueño) |
| PATCH | `/pedidos/:id` | Actualiza parcialmente un pedido (admin o su dueño) |
| DELETE | `/pedidos/:id` | Elimina un pedido (admin o su dueño) |

El campo `total` se calcula automáticamente sumando el precio de los `itemIds` enviados; no se envía manualmente. El `estado` por defecto es `pendiente` y admite: `pendiente`, `en preparacion`, `listo`, `entregado`, `cancelado`.

### Ejemplo de creación

```http
POST http://localhost:3000/pedidos
Content-Type: application/json
```

```json
{
  "usuarioId": 1,
  "sede": "Manta",
  "itemIds": [1, 2]
}
```

## Endpoints de reservas

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/reservas` | Crea una reserva (público) |
| GET | `/reservas` | Lista todas las reservas (solo admin) |
| GET | `/reservas/mias` | Lista las reservas del usuario autenticado |
| GET | `/reservas/:id` | Consulta una reserva (admin o su dueño) |
| PATCH | `/reservas/:id` | Actualiza parcialmente una reserva (admin o su dueño) |
| DELETE | `/reservas/:id` | Elimina una reserva (admin o su dueño) |

El campo `usuarioId` es opcional, para permitir reservas de personas no registradas. El `estado` por defecto es `pendiente` y admite: `pendiente`, `confirmada`, `cancelada`.

### Ejemplo de creación

```http
POST http://localhost:3000/reservas
Content-Type: application/json
```

```json
{
  "nombre": "Karla",
  "email": "karla@ejemplo.com",
  "fechaReserva": "2026-10-05",
  "sede": "Manta"
}
```

## Pruebas

### Pruebas unitarias (Jest, repositorios simulados)

```bash
npm run build
npm test -- --runInBand
```

Cubren las reglas de negocio de los servicios: `PedidosService` (total calculado en el servidor, estado forzado, pedido a nombre de otro, propiedad de recursos, reglas de estado), `UsuariosService` (contraseñas, correo duplicado, login, cuenta desactivada), `ReservasService`, `RolesGuard` y `AllExceptionsFilter`, además de las pruebas de la Etapa 2 para el menú.

### Pruebas E2E (HTTP real con supertest y PostgreSQL)

Las pruebas E2E insertan y borran datos, por lo que usan **una base de datos aparte**:

1. Crear la base: `CREATE DATABASE tasty_uleam_test;`
2. Copiar `.env.test.example` como `.env.test` y completar la contraseña de PostgreSQL. `DB_NAME` debe contener la palabra `test`; de lo contrario las pruebas se niegan a ejecutarse.
3. Ejecutar:

```bash
npm run test:e2e
```

Las migraciones se aplican solas al iniciar la suite, y el administrador de prueba se siembra directamente en la base. Casos cubiertos: validación inválida (`400` con formato estándar), registro, login correcto e incorrecto, ruta protegida sin token y con token inválido (`401`), acceso por rol (`403` para clientes en menú, usuarios, reservas y pedidos ajenos), escalada de privilegios bloqueada al registrarse, y el CRUD de menú (admin) y pedidos (cliente) de punta a punta.

### Crear el usuario administrador

```bash
# en .env: ADMIN_EMAIL=... y ADMIN_PASSWORD=...
npm run migration:run
npm run seed:admin
```

## Changelog

### Etapa 3 — Autorización, calidad y documentación

- **Observación resuelta de la Etapa 2:** `POST/PATCH/DELETE /menu` y `GET /usuarios` eran públicos; ahora exigen JWT y rol.
- Nueva columna `usuarios.rol` (`admin` | `cliente`) con la migración `AddRolToUsuarios1795400000000`; el JWT incluye el rol.
- `@Roles()`, `RolesGuard`, `@CurrentUser()` y regla de propiedad de recursos (`assertDuenioOAdmin`).
- Endpoints nuevos: `GET /pedidos/mios` y `GET /reservas/mias`.
- Filtro global de excepciones con formato único de error.
- Swagger/OpenAPI en `/docs` con autenticación Bearer, DTOs, respuestas y ejemplos.
- Pruebas unitarias de servicios, guard y filtro; pruebas E2E con supertest.
- `app.setup.ts` centraliza la configuración que comparten `main.ts` y las pruebas E2E.
- Los endpoints de la Etapa 2 conservan su ruta y sus DTOs; el cambio visible es que las operaciones sensibles ahora exigen autenticación y rol.
- La creación de reservas mantiene el modo anónimo; para asociarla a un usuario requiere JWT y aplica la regla de propiedad (salvo admin).

### Limitaciones conocidas

- No hay un endpoint para cambiar el rol de un usuario; el administrador se siembra con `npm run seed:admin`.

### Checklist de evidencia manual

Las capturas de despliegue y pruebas integradas disponibles para la Etapa 4 están en [`evidencias/etapa4/`](evidencias/etapa4/). El índice de esa carpeta detalla su alcance; no sustituye las comprobaciones manuales pendientes de esta lista.

- [ ] `POST /menu` con token de cliente devuelve `403`; con token de admin devuelve `201`.
- [ ] `GET /menu?search=hamburguesa&page=1&limit=5&sortBy=precio&order=DESC` devuelve `data` y `meta`.
- [ ] `POST /pedidos` calcula el total y crea el registro con `201`.
- [ ] `POST /pedidos` sin token devuelve `401`.
- [ ] Un cliente no puede ver el pedido de otro (`403`).
- [ ] Una reserva con `usuarioId` solo se asocia a la cuenta autenticada (o a cualquier cuenta si es admin).
- [ ] `GET /usuarios` con token de cliente devuelve `403`.
- [ ] Un query param inválido de `/menu` devuelve `400` con el formato estándar.
- [ ] `http://localhost:3000/docs` muestra el botón **Authorize** y los endpoints documentados.
- [ ] `npm run migration:show` marca ambas migraciones como aplicadas.
