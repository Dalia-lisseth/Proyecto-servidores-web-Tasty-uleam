import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Rol } from '../common/enums/rol.enum';
import { Usuario } from './entities/usuario.entity';
import { UsuariosService } from './usuarios.service';

const mockFn = () => jest.fn<(...args: any[]) => any>();

describe('UsuariosService', () => {
  let service: UsuariosService;

  const queryBuilder = {
    addSelect: mockFn(),
    where: mockFn(),
    getOne: mockFn(),
  };
  const usuariosRepo = {
    findOneBy: mockFn(),
    create: mockFn(),
    save: mockFn(),
    createQueryBuilder: mockFn(),
  };
  const jwtService = { signAsync: mockFn() };

  const datosRegistro = {
    nombre: 'Karla',
    apellido: 'Andrade',
    email: 'Karla@Ejemplo.com',
    telefono: '0991234567',
    password: 'clave-segura',
    confirmPassword: 'clave-segura',
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    queryBuilder.addSelect.mockReturnValue(queryBuilder);
    queryBuilder.where.mockReturnValue(queryBuilder);
    usuariosRepo.createQueryBuilder.mockReturnValue(queryBuilder);
    usuariosRepo.create.mockImplementation((datos) => datos);
    usuariosRepo.save.mockImplementation(async (usuario) => ({ id: 1, ...usuario }));
    jwtService.signAsync.mockResolvedValue('token-falso');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuariosService,
        { provide: getRepositoryToken(Usuario), useValue: usuariosRepo },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get(UsuariosService);
  });

  describe('create', () => {
    it('rechaza contraseñas que no coinciden', async () => {
      await expect(
        service.create({ ...datosRegistro, confirmPassword: 'otra-clave' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza un correo ya registrado', async () => {
      usuariosRepo.findOneBy.mockResolvedValue({ id: 9 });

      await expect(service.create(datosRegistro)).rejects.toThrow(ConflictException);
    });

    it('crea siempre un cliente, con correo en minúsculas y sin devolver la contraseña', async () => {
      usuariosRepo.findOneBy.mockResolvedValue(null);

      const usuario = await service.create(datosRegistro);

      expect(usuario).not.toHaveProperty('password');
      expect(usuario.rol).toBe(Rol.CLIENTE);
      expect(usuario.email).toBe('karla@ejemplo.com');

      const guardado = usuariosRepo.create.mock.calls[0][0] as { password: string };
      expect(guardado.password).not.toBe('clave-segura');
      expect(await bcrypt.compare('clave-segura', guardado.password)).toBe(true);
    });
  });

  describe('login', () => {
    it('emite un JWT con sub, email y rol cuando las credenciales son correctas', async () => {
      queryBuilder.getOne.mockResolvedValue({
        id: 7,
        email: 'karla@ejemplo.com',
        rol: Rol.CLIENTE,
        activo: true,
        password: await bcrypt.hash('clave-segura', 4),
      });

      const respuesta = await service.login({
        email: 'Karla@Ejemplo.com',
        password: 'clave-segura',
      });

      expect(respuesta.access_token).toBe('token-falso');
      expect(respuesta.usuario).not.toHaveProperty('password');
      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: 7,
        email: 'karla@ejemplo.com',
        rol: Rol.CLIENTE,
      });
    });

    it('rechaza una contraseña incorrecta con 401', async () => {
      queryBuilder.getOne.mockResolvedValue({
        id: 7,
        activo: true,
        password: await bcrypt.hash('clave-segura', 4),
      });

      await expect(
        service.login({ email: 'karla@ejemplo.com', password: 'incorrecta' }),
      ).rejects.toThrow(UnauthorizedException);
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('rechaza un correo inexistente con 401', async () => {
      queryBuilder.getOne.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nadie@ejemplo.com', password: 'clave-segura' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rechaza una cuenta desactivada con 401', async () => {
      queryBuilder.getOne.mockResolvedValue({
        id: 7,
        activo: false,
        password: await bcrypt.hash('clave-segura', 4),
      });

      await expect(
        service.login({ email: 'karla@ejemplo.com', password: 'clave-segura' }),
      ).rejects.toThrow('La cuenta está desactivada');
    });
  });

  describe('findOne', () => {
    it('lanza NotFound si el usuario no existe', async () => {
      usuariosRepo.findOneBy.mockResolvedValue(null);

      await expect(service.findOne(404)).rejects.toThrow(NotFoundException);
    });
  });
});
