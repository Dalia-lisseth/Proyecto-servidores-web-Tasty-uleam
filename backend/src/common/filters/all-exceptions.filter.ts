import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

const NOMBRES_HTTP: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  413: 'Payload Too Large',
  415: 'Unsupported Media Type',
  422: 'Unprocessable Entity',
  500: 'Internal Server Error',
};

/** Errores de Express/body-parser (http-errors): traen status 4xx pero no son HttpException. */
function esErrorHttpDeExpress(
  e: unknown,
): e is { status: number; message: string } {
  return (
    typeof e === 'object' &&
    e !== null &&
    'status' in e &&
    typeof (e as { status: unknown }).status === 'number' &&
    (e as { status: number }).status >= 400 &&
    (e as { status: number }).status < 500
  );
}

/**
 * Responsabilidad única: dar el MISMO formato de error a toda la API.
 * - HttpException (incluye ValidationPipe, guards y errores de negocio): conserva status y mensaje.
 * - Violación de unicidad en PostgreSQL (23505): 409.
 * - Cualquier otra cosa es un error de programación: responde 500 genérico
 *   al cliente pero REGISTRA el stack completo, para no ocultar el fallo.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR as number;
    let message: string | string[] = 'Error interno del servidor';
    let error = NOMBRES_HTTP[500];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const cuerpo = exception.getResponse();

      if (typeof cuerpo === 'string') {
        message = cuerpo;
        error = NOMBRES_HTTP[status] ?? exception.name;
      } else {
        const obj = cuerpo as { message?: string | string[]; error?: string };
        message = obj.message ?? exception.message;
        error = obj.error ?? NOMBRES_HTTP[status] ?? exception.name;
      }
    } else if (
      exception instanceof QueryFailedError &&
      (exception as unknown as { code?: string }).code === '23505'
    ) {
      status = HttpStatus.CONFLICT;
      message = 'Ya existe un registro con ese valor único';
      error = NOMBRES_HTTP[409];
    } else if (esErrorHttpDeExpress(exception)) {
      status = exception.status;
      message = exception.message;
      error = NOMBRES_HTTP[status] ?? 'Bad Request';
    }

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorBody = {
      statusCode: status,
      error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(status).json(body);
  }
}
