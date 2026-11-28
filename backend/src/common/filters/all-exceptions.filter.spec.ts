import { jest } from '@jest/globals';
import {
  ArgumentsHost,
  BadRequestException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();
  const json = jest.fn<(...args: any[]) => any>();
  const status = jest.fn<(...args: any[]) => any>();
  let logError: ReturnType<typeof jest.spyOn>;

  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status, json }),
      getRequest: () => ({ method: 'GET', url: '/ruta-de-prueba' }),
    }),
  } as unknown as ArgumentsHost;

  const cuerpoRespondido = () => json.mock.calls[0][0] as Record<string, any>;

  beforeEach(() => {
    json.mockReset();
    status.mockReset();
    status.mockReturnValue({ json });
    logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => logError.mockRestore());

  it('conserva el estado y los mensajes de validación de una HttpException', () => {
    filter.catch(
      new BadRequestException(['maxPrecio must not be less than 0']),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(cuerpoRespondido()).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      message: ['maxPrecio must not be less than 0'],
      path: '/ruta-de-prueba',
    });
    expect(cuerpoRespondido().timestamp).toBeDefined();
    expect(logError).not.toHaveBeenCalled();
  });

  it('da el mismo formato a un 404 de negocio', () => {
    filter.catch(new NotFoundException('Pedido no encontrado'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(cuerpoRespondido()).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      message: 'Pedido no encontrado',
    });
  });

  it('traduce una violación de unicidad de PostgreSQL (23505) a 409', () => {
    const driverError = Object.assign(new Error('duplicate key'), { code: '23505' });

    filter.catch(new QueryFailedError('INSERT', [], driverError), host);

    expect(status).toHaveBeenCalledWith(409);
    expect(cuerpoRespondido().error).toBe('Conflict');
  });

  it('trata un error de body-parser (JSON inválido) como 400, no como 500', () => {
    filter.catch({ status: 400, message: 'Unexpected token } in JSON' }, host);

    expect(status).toHaveBeenCalledWith(400);
    expect(cuerpoRespondido().error).toBe('Bad Request');
  });

  it('un error de programación responde 500 genérico pero se registra con su stack', () => {
    const fallo = new TypeError('Cannot read properties of undefined');

    filter.catch(fallo, host);

    expect(status).toHaveBeenCalledWith(500);
    expect(cuerpoRespondido().message).toBe('Error interno del servidor');
    expect(JSON.stringify(cuerpoRespondido())).not.toContain('Cannot read properties');
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toContain('TypeError');
  });
});
