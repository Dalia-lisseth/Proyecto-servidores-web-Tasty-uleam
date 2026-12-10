export interface ApiUser {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  rol: 'admin' | 'cliente';
}

export interface ApiMenuItem {
  id: number;
  nombre: string;
  precio: number | string;
  categoria: string;
  sede: string;
  descripcion: string;
  ingredientes?: string;
  imagen?: string;
}

export interface PaginatedMenuResponse {
  data: ApiMenuItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export interface LoginResponse {
  access_token: string;
  usuario: ApiUser;
}

interface ApiErrorBody {
  message?: string | string[];
  error?: string;
}

export class ApiError extends Error {
  public readonly status: number;

  constructor(
    status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000')
  .replace(/\/+$/, '');

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    token?: string;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' });
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      ...(options.body === undefined
        ? {}
        : { body: JSON.stringify(options.body) }),
    });
  } catch {
    throw new ApiError(
      0,
      'No se pudo conectar con la API. Comprueba que el servidor esté en ejecución.',
    );
  }

  const responseText = await response.text();
  let responseBody: unknown;
  if (responseText) {
    try {
      responseBody = JSON.parse(responseText) as unknown;
    } catch {
      responseBody = responseText;
    }
  }

  if (!response.ok) {
    const body = responseBody as ApiErrorBody | undefined;
    const message = Array.isArray(body?.message)
      ? body.message.join('. ')
      : typeof body?.message === 'string'
        ? body.message
        : typeof responseBody === 'string'
          ? responseBody
          : `La solicitud falló (${response.status}).`;

    throw new ApiError(response.status, message);
  }

  return responseBody as T;
}

export function mensajeErrorApi(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Ocurrió un error inesperado. Intenta nuevamente.';
  }

  switch (error.status) {
    case 0:
      return error.message;
    case 400:
      return `Revisa los datos enviados: ${error.message}`;
    case 401:
      return 'Tu sesión no es válida o tus credenciales son incorrectas. Inicia sesión nuevamente.';
    case 403:
      return 'Tu cuenta no tiene permisos para realizar esta acción.';
    case 404:
      return 'No encontramos el recurso solicitado.';
    default:
      return error.message;
  }
}
