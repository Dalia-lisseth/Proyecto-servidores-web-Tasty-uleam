import { jest } from '@jest/globals';
import { INestApplication } from '@nestjs/common';
import { configureCors, parseOrigins } from './app.setup';

describe('app.setup (CORS por variables de entorno)', () => {
  const crearApp = (corsOrigins?: string) => {
    const enableCors = jest.fn();
    const app = {
      get: () => ({ get: () => corsOrigins }),
      enableCors,
    } as unknown as INestApplication;
    return { app, enableCors };
  };

  describe('parseOrigins', () => {
    it('separa por comas, recorta espacios y descarta vacíos', () => {
      expect(parseOrigins(' http://a.com , http://b.com,, ')).toEqual([
        'http://a.com',
        'http://b.com',
      ]);
    });

    it('devuelve un arreglo vacío si la variable no existe', () => {
      expect(parseOrigins(undefined)).toEqual([]);
      expect(parseOrigins('')).toEqual([]);
    });
  });

  describe('configureCors', () => {
    it('no habilita CORS si CORS_ORIGINS no está definida', () => {
      const { app, enableCors } = crearApp(undefined);

      configureCors(app);

      expect(enableCors).not.toHaveBeenCalled();
    });

    it('habilita CORS solo para los orígenes configurados', () => {
      const { app, enableCors } = crearApp('http://localhost:5173,https://tasty.example.com');

      configureCors(app);

      expect(enableCors).toHaveBeenCalledWith(
        expect.objectContaining({
          origin: ['http://localhost:5173', 'https://tasty.example.com'],
          allowedHeaders: ['Content-Type', 'Authorization'],
        }),
      );
    });

    it('permite cualquier origen solo si se declara "*" explícitamente', () => {
      const { app, enableCors } = crearApp('*');

      configureCors(app);

      expect(enableCors).toHaveBeenCalledWith(expect.objectContaining({ origin: '*' }));
    });
  });
});
