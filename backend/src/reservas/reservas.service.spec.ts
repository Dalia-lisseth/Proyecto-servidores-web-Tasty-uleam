import { jest } from '@jest/globals';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Rol } from '../common/enums/rol.enum';
import type { AuthUser } from '../common/types/auth-user';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Reserva } from './entities/reserva.entity';
import { ReservasService } from './reservas.service';

const mockFn = () => jest.fn<(...args: any[]) => any>();

describe('ReservasService', () => {
  let service: ReservasService;

  const reservasRepo = {
    create: mockFn(),
    save: mockFn(),
    find: mockFn(),
    findOneBy: mockFn(),
    remove: mockFn(),
  };
  const usuariosRepo = { findOneBy: mockFn() };

  const cliente: AuthUser = { sub: 1, email: 'c@test.com', rol: Rol.CLIENTE };
  const admin: AuthUser = { sub: 99, email: 'a@test.com', rol: Rol.ADMIN };

  beforeEach(async () => {
    jest.resetAllMocks();
    reservasRepo.create.mockImplementation((datos) => datos);
    reservasRepo.save.mockImplementation(async (reserva) => reserva);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReservasService,
        { provide: getRepositoryToken(Reserva), useValue: reservasRepo },
        { provide: getRepositoryToken(Usuario), useValue: usuariosRepo },
      ],
    }).compile();

    service = module.get(ReservasService);
  });

  it('crea una reserva anónima en estado pendiente', async () => {
    const reserva = await service.create({
      nombre: 'Karla',
      email: 'karla@ejemplo.com',
      fechaReserva: '2026-12-05',
      sede: 'Manta',
    });

    expect(reserva.estado).toBe('pendiente');
    expect(reserva.usuarioId).toBeUndefined();
  });

  it('lanza NotFound si la reserva se asocia a un usuario inexistente', async () => {
    usuariosRepo.findOneBy.mockResolvedValue(null);

    await expect(
      service.create({
        nombre: 'Karla',
        email: 'karla@ejemplo.com',
        fechaReserva: '2026-12-05',
        sede: 'Manta',
        usuarioId: 55,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('una reserva anónima solo la puede consultar un admin', async () => {
    const anonima = { id: 3, usuarioId: null };
    reservasRepo.findOneBy.mockResolvedValue(anonima);

    await expect(service.findOne(3, cliente)).rejects.toThrow(ForbiddenException);
    await expect(service.findOne(3, admin)).resolves.toBe(anonima);
  });

  it('un cliente no puede consultar la reserva de otro usuario', async () => {
    reservasRepo.findOneBy.mockResolvedValue({ id: 3, usuarioId: 2 });

    await expect(service.findOne(3, cliente)).rejects.toThrow(ForbiddenException);
  });

  it('un cliente solo puede cambiar el estado a "cancelada"', async () => {
    reservasRepo.findOneBy.mockResolvedValue({ id: 3, usuarioId: 1, estado: 'pendiente' });
    await expect(
      service.update(3, { estado: 'confirmada' }, cliente),
    ).rejects.toThrow(ForbiddenException);

    reservasRepo.findOneBy.mockResolvedValue({ id: 3, usuarioId: 1, estado: 'pendiente' });
    const cancelada = await service.update(3, { estado: 'cancelada' }, cliente);
    expect(cancelada.estado).toBe('cancelada');
  });
});
