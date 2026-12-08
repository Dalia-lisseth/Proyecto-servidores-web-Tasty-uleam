import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

/** Configuración común: la usan main.ts y las pruebas E2E. */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
}

/** Convierte "http://a.com, http://b.com" en ['http://a.com', 'http://b.com']. */
export function parseOrigins(valor?: string): string[] {
  return (valor ?? '')
    .split(',')
    .map((origen) => origen.trim())
    .filter((origen) => origen.length > 0);
}

/**
 * CORS controlado por la variable CORS_ORIGINS (lista separada por comas).
 * Sin la variable, CORS queda deshabilitado (solo mismo origen).
 * La autenticación usa el encabezado Authorization, por eso no se habilitan cookies.
 */
export function configureCors(app: INestApplication): void {
  const origenes = parseOrigins(
    app.get(ConfigService).get<string>('CORS_ORIGINS'),
  );

  if (origenes.length === 0) {
    return;
  }

  app.enableCors({
    origin: origenes.includes('*') ? '*' : origenes,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  });
}

export function setupSwagger(app: INestApplication): void {
  const config = app.get(ConfigService);
  const urlLocal = `http://localhost:${config.get<string>('PORT') ?? 3000}`;
  const urlPublica = config.get<string>('PUBLIC_API_URL');

  const builder = new DocumentBuilder()
    .setTitle('Tasty Uleam API')
    .setDescription(
      'API del sistema de gestión gastronómica universitaria de la ULEAM: menú, usuarios, pedidos y reservas.',
    )
    .setVersion('4.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    );

  // Con PUBLIC_API_URL definida (producción), ese servidor aparece primero
  if (urlPublica) {
    builder.addServer(urlPublica, 'Producción');
  }
  builder.addServer(urlLocal, 'Local');

  const document = SwaggerModule.createDocument(app, builder.build());
  SwaggerModule.setup('docs', app, document);
}
