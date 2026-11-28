import { jest } from '@jest/globals';
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Rol } from '../enums/rol.enum';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const getAllAndOverride = jest.fn<(...args: any[]) => any>();
  const guard = new RolesGuard({ getAllAndOverride } as unknown as Reflector);

  const contextoConUsuario = (user?: { rol: Rol }) =>
    ({
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  beforeEach(() => getAllAndOverride.mockReset());

  it('permite el acceso si la ruta no declara roles', () => {
    getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(contextoConUsuario({ rol: Rol.CLIENTE }))).toBe(true);
  });

  it('permite el acceso si el rol del usuario está entre los permitidos', () => {
    getAllAndOverride.mockReturnValue([Rol.ADMIN]);

    expect(guard.canActivate(contextoConUsuario({ rol: Rol.ADMIN }))).toBe(true);
  });

  it('responde 403 si el rol no está permitido', () => {
    getAllAndOverride.mockReturnValue([Rol.ADMIN]);

    expect(() => guard.canActivate(contextoConUsuario({ rol: Rol.CLIENTE }))).toThrow(
      ForbiddenException,
    );
  });

  it('responde 401 si no hay usuario autenticado', () => {
    getAllAndOverride.mockReturnValue([Rol.ADMIN]);

    expect(() => guard.canActivate(contextoConUsuario(undefined))).toThrow(
      UnauthorizedException,
    );
  });
});
