import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { DataSource, In } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp, configureCors } from '../src/app.setup';
import { Rol } from '../src/common/enums/rol.enum';
import { MenuItem } from '../src/menu/entities/menu-item.entity';
import { Usuario } from '../src/usuarios/entities/usuario.entity';

describe('Tasty Uleam API (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  const sufijo = Date.now();
  const emailAdmin = `admin.${sufijo}@e2e.test`;
  const emailCliente = `cliente.${sufijo}@e2e.test`;
  const emailOtro = `otro.${sufijo}@e2e.test`;
  const clave = 'clave-segura';

  let tokenAdmin: string;
  let tokenCliente: string;
  let tokenOtro: string;
  let idCliente: number;
  let idOtro: number;
  let idProducto: number;

  const http = () => request(app.getHttpServer());

  const registrar = (email: string) =>
    http().post('/usuarios').send({
      nombre: 'Prueba',
      apellido: 'E2E',
      email,
      telefono: '0991234567',
      password: clave,
      confirmPassword: clave,
    });

  const login = (email: string, password = clave) =>
    http().post('/usuarios/login').send({ email, password });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    configureCors(app);
    await app.init();

    // Seguridad: estas pruebas insertan y borran datos, nunca contra la BD de desarrollo
    const nombreBd = app.get(ConfigService).get<string>('DB_NAME') ?? '';
    if (!nombreBd.includes('test')) {
      throw new Error(
        `DB_NAME="${nombreBd}" no parece una base de pruebas. Crea .env.test con DB_NAME=tasty_uleam_test.`,
      );
    }

    dataSource = app.get(DataSource);
    await dataSource.runMigrations();

    // El registro público nunca crea admins: se siembra directamente
    await dataSource.getRepository(Usuario).save({
      nombre: 'Admin',
      apellido: 'E2E',
      email: emailAdmin,
      telefono: '0000000000',
      password: await bcrypt.hash(clave, 4),
      rol: Rol.ADMIN,
    });

    const respuestaAdmin = await login(emailAdmin);
    tokenAdmin = respuestaAdmin.body.access_token;
  });

  afterAll(async () => {
    // Los pedidos y reservas de estos usuarios se limpian por CASCADE / SET NULL
    await dataSource
      .getRepository(Usuario)
      .delete({ email: In([emailAdmin, emailCliente, emailOtro]) });
    await dataSource.getRepository(MenuItem).delete({ nombre: `E2E ${sufijo}` });
    await app.close();
  });

  describe('preparación para la integración con el cliente web', () => {
    const ORIGEN_PERMITIDO = 'http://localhost:5173';

    it('GET /health responde 200 sin autenticación', async () => {
      const res = await http().get('/health');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });

    it('CORS: la solicitud previa (preflight) del origen configurado se acepta', async () => {
      const res = await http()
        .options('/menu')
        .set('Origin', ORIGEN_PERMITIDO)
        .set('Access-Control-Request-Method', 'GET');

      expect(res.status).toBe(204);
      expect(res.headers['access-control-allow-origin']).toBe(ORIGEN_PERMITIDO);
    });

    it('CORS: un origen no configurado no recibe el encabezado de autorización', async () => {
      const res = await http().get('/menu').set('Origin', 'http://sitio-no-permitido.com');

      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('validación y formato de errores', () => {
    it('POST /usuarios con datos inválidos responde 400 con el formato estándar', async () => {
      const res = await http().post('/usuarios').send({ email: 'no-es-un-correo' });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        statusCode: 400,
        error: 'Bad Request',
        path: '/usuarios',
      });
      expect(Array.isArray(res.body.message)).toBe(true);
      expect(res.body.timestamp).toBeDefined();
    });

    it('GET /menu con rango de precios inválido responde 400', async () => {
      const res = await http().get('/menu?minPrecio=-5');

      expect(res.status).toBe(400);
      expect(res.body.statusCode).toBe(400);
    });

    it('una ruta inexistente responde 404 con el mismo formato', async () => {
      const res = await http().get('/ruta-que-no-existe');

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ statusCode: 404, error: 'Not Found' });
      expect(res.body.path).toBe('/ruta-que-no-existe');
    });
  });

  describe('registro y login', () => {
    it('registra clientes y nunca devuelve la contraseña', async () => {
      const res = await registrar(emailCliente);
      idCliente = res.body.id;

      expect(res.status).toBe(201);
      expect(res.body.rol).toBe(Rol.CLIENTE);
      expect(res.body).not.toHaveProperty('password');

      const otro = await registrar(emailOtro);
      idOtro = otro.body.id;
      expect(otro.status).toBe(201);
    });

    it('no permite elegir el rol al registrarse (escalada de privilegios)', async () => {
      const res = await http().post('/usuarios').send({
        nombre: 'Intruso',
        apellido: 'E2E',
        email: `intruso.${sufijo}@e2e.test`,
        telefono: '0991234567',
        password: clave,
        confirmPassword: clave,
        rol: 'admin',
      });

      expect(res.status).toBe(400);
    });

    it('rechaza un correo duplicado con 409', async () => {
      const res = await registrar(emailCliente);

      expect(res.status).toBe(409);
    });

    it('login correcto devuelve el JWT', async () => {
      const res = await login(emailCliente);
      tokenCliente = res.body.access_token;

      expect(res.status).toBe(201);
      expect(tokenCliente).toEqual(expect.any(String));
      expect(res.body.usuario).not.toHaveProperty('password');

      tokenOtro = (await login(emailOtro)).body.access_token;
    });

    it('login con contraseña incorrecta responde 401', async () => {
      const res = await login(emailCliente, 'clave-equivocada');

      expect(res.status).toBe(401);
      expect(res.body.statusCode).toBe(401);
    });
  });

  describe('rutas protegidas y autorización por rol', () => {
    it('POST /pedidos sin token responde 401', async () => {
      const res = await http()
        .post('/pedidos')
        .send({ usuarioId: 1, sede: 'Manta', itemIds: [1] });

      expect(res.status).toBe(401);
    });

    it('POST /pedidos con un token inválido responde 401', async () => {
      const res = await http()
        .post('/pedidos')
        .set('Authorization', 'Bearer token-inventado')
        .send({ usuarioId: 1, sede: 'Manta', itemIds: [1] });

      expect(res.status).toBe(401);
    });

    it('un cliente no puede crear productos del menú (403)', async () => {
      const res = await http()
        .post('/menu')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .send({
          nombre: 'No permitido',
          precio: 1,
          categoria: 'Bebidas',
          sede: 'Manta',
          descripcion: 'x',
        });

      expect(res.status).toBe(403);
    });

    it('un cliente no puede listar usuarios, pero un admin sí (sin contraseñas)', async () => {
      const comoCliente = await http()
        .get('/usuarios')
        .set('Authorization', `Bearer ${tokenCliente}`);
      expect(comoCliente.status).toBe(403);

      const comoAdmin = await http()
        .get('/usuarios')
        .set('Authorization', `Bearer ${tokenAdmin}`);
      expect(comoAdmin.status).toBe(200);
      expect(comoAdmin.body.length).toBeGreaterThan(0);
      expect(comoAdmin.body[0]).not.toHaveProperty('password');
    });

    it('un cliente puede ver su cuenta pero no la de otro', async () => {
      const propia = await http()
        .get(`/usuarios/${idCliente}`)
        .set('Authorization', `Bearer ${tokenCliente}`);
      expect(propia.status).toBe(200);

      const ajena = await http()
        .get(`/usuarios/${idOtro}`)
        .set('Authorization', `Bearer ${tokenCliente}`);
      expect(ajena.status).toBe(403);
    });

    it('un cliente no puede listar todas las reservas (403)', async () => {
      const res = await http()
        .get('/reservas')
        .set('Authorization', `Bearer ${tokenCliente}`);

      expect(res.status).toBe(403);
    });
  });

  describe('CRUD crítico: menú (admin) y pedidos (cliente)', () => {
    it('el admin crea un producto y es visible públicamente', async () => {
      const creado = await http()
        .post('/menu')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          nombre: `E2E ${sufijo}`,
          precio: 4.5,
          categoria: 'Bebidas',
          sede: 'Manta',
          descripcion: 'Producto de prueba',
        });
      idProducto = creado.body.id;

      expect(creado.status).toBe(201);

      const lectura = await http().get(`/menu/${idProducto}`);
      expect(lectura.status).toBe(200);
      expect(lectura.body.nombre).toBe(`E2E ${sufijo}`);
    });

    it('GET /menu devuelve data y meta de paginación', async () => {
      const res = await http().get(`/menu?search=E2E ${sufijo}&page=1&limit=5`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.meta).toMatchObject({ page: 1, limit: 5 });
    });

    let idPedido: number;

    it('un cliente crea su pedido y el total lo calcula el servidor', async () => {
      const res = await http()
        .post('/pedidos')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .send({ usuarioId: idCliente, sede: 'Manta', itemIds: [idProducto] });
      idPedido = res.body.id;

      expect(res.status).toBe(201);
      expect(Number(res.body.total)).toBe(4.5);
      expect(res.body.estado).toBe('pendiente');
      expect(res.body.usuario.id).toBe(idCliente);
      expect(res.body.items).toHaveLength(1);
    });

    it('un cliente no puede crear un pedido a nombre de otro (403)', async () => {
      const res = await http()
        .post('/pedidos')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .send({ usuarioId: idOtro, sede: 'Manta', itemIds: [idProducto] });

      expect(res.status).toBe(403);
    });

    it('un producto inexistente responde 404', async () => {
      const res = await http()
        .post('/pedidos')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .send({ usuarioId: idCliente, sede: 'Manta', itemIds: [999999] });

      expect(res.status).toBe(404);
    });

    it('otro cliente no puede ver, modificar ni borrar ese pedido (403)', async () => {
      const auth = { Authorization: `Bearer ${tokenOtro}` };

      expect((await http().get(`/pedidos/${idPedido}`).set(auth)).status).toBe(403);
      expect(
        (await http().patch(`/pedidos/${idPedido}`).set(auth).send({ sede: 'Chone' })).status,
      ).toBe(403);
      expect((await http().delete(`/pedidos/${idPedido}`).set(auth)).status).toBe(403);
    });

    it('el dueño y el admin pueden ver el pedido; /pedidos/mios lista solo los propios', async () => {
      const propio = await http()
        .get(`/pedidos/${idPedido}`)
        .set('Authorization', `Bearer ${tokenCliente}`);
      expect(propio.status).toBe(200);

      const admin = await http()
        .get(`/pedidos/${idPedido}`)
        .set('Authorization', `Bearer ${tokenAdmin}`);
      expect(admin.status).toBe(200);

      const mios = await http()
        .get('/pedidos/mios')
        .set('Authorization', `Bearer ${tokenCliente}`);
      expect(mios.status).toBe(200);
      expect(mios.body.every((p: { usuarioId: number }) => p.usuarioId === idCliente)).toBe(true);
    });

    it('un cliente no puede listar todos los pedidos (403), un admin sí', async () => {
      const comoCliente = await http()
        .get('/pedidos')
        .set('Authorization', `Bearer ${tokenCliente}`);
      expect(comoCliente.status).toBe(403);

      const comoAdmin = await http()
        .get('/pedidos')
        .set('Authorization', `Bearer ${tokenAdmin}`);
      expect(comoAdmin.status).toBe(200);
    });

    it('un cliente solo puede cancelar su pedido, no marcarlo como entregado', async () => {
      const auth = { Authorization: `Bearer ${tokenCliente}` };

      const invalido = await http()
        .patch(`/pedidos/${idPedido}`)
        .set(auth)
        .send({ estado: 'entregado' });
      expect(invalido.status).toBe(403);

      const cancelado = await http()
        .patch(`/pedidos/${idPedido}`)
        .set(auth)
        .send({ estado: 'cancelado' });
      expect(cancelado.status).toBe(200);
      expect(cancelado.body.estado).toBe('cancelado');
    });

    it('el dueño elimina su pedido y luego responde 404', async () => {
      // Se crea uno nuevo (el anterior ya quedó cancelado, y un cliente solo borra pendientes)
      const nuevo = await http()
        .post('/pedidos')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .send({ usuarioId: idCliente, sede: 'Manta', itemIds: [idProducto] });

      const borrado = await http()
        .delete(`/pedidos/${nuevo.body.id}`)
        .set('Authorization', `Bearer ${tokenCliente}`);
      expect(borrado.status).toBe(200);

      const lectura = await http()
        .get(`/pedidos/${nuevo.body.id}`)
        .set('Authorization', `Bearer ${tokenAdmin}`);
      expect(lectura.status).toBe(404);
    });

    it('el admin elimina el producto del menú', async () => {
      const borrado = await http()
        .delete(`/menu/${idProducto}`)
        .set('Authorization', `Bearer ${tokenAdmin}`);
      expect(borrado.status).toBe(200);

      const lectura = await http().get(`/menu/${idProducto}`);
      expect(lectura.status).toBe(404);
    });
  });

  describe('reservas', () => {
    it('solo permite asociar reservas con una cuenta autenticada propia', async () => {
      const datosReserva = {
        nombre: 'Cliente E2E',
        email: emailCliente,
        fechaReserva: '2026-12-05',
        sede: 'Manta',
        usuarioId: idCliente,
      };

      const sinToken = await http().post('/reservas').send(datosReserva);
      expect(sinToken.status).toBe(401);

      const ajena = await http()
        .post('/reservas')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .send({ ...datosReserva, usuarioId: idOtro });
      expect(ajena.status).toBe(403);

      const propia = await http()
        .post('/reservas')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .send(datosReserva);
      expect(propia.status).toBe(201);
      expect(propia.body.usuarioId).toBe(idCliente);

      const eliminada = await http()
        .delete(`/reservas/${propia.body.id}`)
        .set('Authorization', `Bearer ${tokenCliente}`);
      expect(eliminada.status).toBe(200);
    });

    it('cualquiera puede registrar una reserva anónima', async () => {
      const res = await http().post('/reservas').send({
        nombre: 'Visitante',
        email: 'visitante@e2e.test',
        fechaReserva: '2026-12-05',
        sede: 'Manta',
      });

      expect(res.status).toBe(201);
      expect(res.body.estado).toBe('pendiente');

      // Limpieza: una reserva anónima no se borra por CASCADE
      await http()
        .delete(`/reservas/${res.body.id}`)
        .set('Authorization', `Bearer ${tokenAdmin}`);
    });
  });
});
