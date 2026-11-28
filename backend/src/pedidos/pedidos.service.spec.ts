import { jest } from '@jest/globals';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Rol } from '../common/enums/rol.enum';
import type { AuthUser } from '../common/types/auth-user';
import { MenuItem } from '../menu/entities/menu-item.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Pedido } from './entities/pedido.entity';
import { PedidosService } from './pedidos.service';

const mockFn = () => jest.fn<(...args: any[]) => any>();

describe('PedidosService', () => {
  let service: PedidosService;

  const pedidosRepo = {
    create: mockFn(),
    save: mockFn(),
    find: mockFn(),
    findOneBy: mockFn(),
    remove: mockFn(),
  };
  const usuariosRepo = { findOneBy: mockFn() };
  const menuRepo = { findBy: mockFn() };

  const cliente: AuthUser = { sub: 1, email: 'cliente@test.com', rol: Rol.CLIENTE };
  const admin: AuthUser = { sub: 99, email: 'admin@test.com', rol: Rol.ADMIN };

  beforeEach(async () => {
    jest.resetAllMocks();
    pedidosRepo.create.mockImplementation((datos) => datos);
    pedidosRepo.save.mockImplementation(async (pedido) => pedido);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PedidosService,
        { provide: getRepositoryToken(Pedido), useValue: pedidosRepo },
        { provide: getRepositoryToken(Usuario), useValue: usuariosRepo },
        { provide: getRepositoryToken(MenuItem), useValue: menuRepo },
      ],
    }).compile();

    service = module.get(PedidosService);
  });

  describe('create', () => {
    it('calcula el total en el servidor y fuerza estado "pendiente" para un cliente', async () => {
      usuariosRepo.findOneBy.mockResolvedValue({ id: 1 });
      menuRepo.findBy.mockResolvedValue([
        { id: 1, precio: '5.99' },
        { id: 2, precio: '2.50' },
      ]);

      const pedido = await service.create(
        { usuarioId: 1, sede: 'Manta', itemIds: [1, 2], estado: 'entregado' },
        cliente,
      );

      expect(pedido.total).toBe(8.49);
      expect(pedido.estado).toBe('pendiente');
      expect(pedido.usuarioId).toBe(1);
    });

    it('un admin sí puede indicar el estado y crear a nombre de otro usuario', async () => {
      usuariosRepo.findOneBy.mockResolvedValue({ id: 5 });
      menuRepo.findBy.mockResolvedValue([{ id: 1, precio: '3.00' }]);

      const pedido = await service.create(
        { usuarioId: 5, sede: 'Manta', itemIds: [1], estado: 'listo' },
        admin,
      );

      expect(pedido.usuarioId).toBe(5);
      expect(pedido.estado).toBe('listo');
    });

    it('rechaza (403) que un cliente cree un pedido a nombre de otro usuario', async () => {
      await expect(
        service.create({ usuarioId: 2, sede: 'Manta', itemIds: [1] }, cliente),
      ).rejects.toThrow(ForbiddenException);
      expect(usuariosRepo.findOneBy).not.toHaveBeenCalled();
    });

    it('lanza NotFound si el usuario no existe', async () => {
      usuariosRepo.findOneBy.mockResolvedValue(null);

      await expect(
        service.create({ usuarioId: 1, sede: 'Manta', itemIds: [1] }, cliente),
      ).rejects.toThrow(new NotFoundException('Usuario no encontrado'));
    });

    it('lanza NotFound si algún producto del menú no existe', async () => {
      usuariosRepo.findOneBy.mockResolvedValue({ id: 1 });
      menuRepo.findBy.mockResolvedValue([{ id: 1, precio: '5.99' }]);

      await expect(
        service.create({ usuarioId: 1, sede: 'Manta', itemIds: [1, 2] }, cliente),
      ).rejects.toThrow('Uno o más productos del menú no existen');
      expect(pedidosRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('propiedad de recursos', () => {
    it('un cliente no puede consultar el pedido de otro usuario', async () => {
      pedidosRepo.findOneBy.mockResolvedValue({ id: 5, usuarioId: 2 });

      await expect(service.findOne(5, cliente)).rejects.toThrow(ForbiddenException);
    });

    it('el dueño y el admin sí pueden consultar el pedido', async () => {
      const pedido = { id: 5, usuarioId: 1 };
      pedidosRepo.findOneBy.mockResolvedValue(pedido);

      await expect(service.findOne(5, cliente)).resolves.toBe(pedido);
      await expect(service.findOne(5, admin)).resolves.toBe(pedido);
    });

    it('lanza NotFound si el pedido no existe', async () => {
      pedidosRepo.findOneBy.mockResolvedValue(null);

      await expect(service.findOne(77, admin)).rejects.toThrow(NotFoundException);
    });
  });

  describe('reglas de estado para clientes', () => {
    it('un cliente no puede modificar un pedido que ya no está pendiente', async () => {
      pedidosRepo.findOneBy.mockResolvedValue({
        id: 5,
        usuarioId: 1,
        estado: 'en preparacion',
      });

      await expect(
        service.update(5, { sede: 'Chone' }, cliente),
      ).rejects.toThrow('Solo puedes modificar pedidos que están pendientes');
    });

    it('un cliente solo puede cambiar el estado a "cancelado"', async () => {
      pedidosRepo.findOneBy.mockResolvedValue({
        id: 5,
        usuarioId: 1,
        estado: 'pendiente',
      });
      await expect(
        service.update(5, { estado: 'entregado' }, cliente),
      ).rejects.toThrow(ForbiddenException);

      pedidosRepo.findOneBy.mockResolvedValue({
        id: 5,
        usuarioId: 1,
        estado: 'pendiente',
      });
      const cancelado = await service.update(5, { estado: 'cancelado' }, cliente);
      expect(cancelado.estado).toBe('cancelado');
    });

    it('recalcula el total al cambiar los items', async () => {
      pedidosRepo.findOneBy.mockResolvedValue({
        id: 5,
        usuarioId: 1,
        estado: 'pendiente',
        total: 5.99,
      });
      menuRepo.findBy.mockResolvedValue([
        { id: 1, precio: '5.99' },
        { id: 3, precio: '1.10' },
      ]);

      const pedido = await service.update(5, { itemIds: [1, 3] }, cliente);

      expect(pedido.total).toBe(7.09);
    });

    it('un cliente no puede eliminar un pedido no pendiente, pero un admin sí', async () => {
      const pedido = { id: 5, usuarioId: 1, estado: 'listo' };
      pedidosRepo.findOneBy.mockResolvedValue(pedido);

      await expect(service.remove(5, cliente)).rejects.toThrow(ForbiddenException);
      expect(pedidosRepo.remove).not.toHaveBeenCalled();

      await service.remove(5, admin);
      expect(pedidosRepo.remove).toHaveBeenCalledWith(pedido);
    });
  });
});
