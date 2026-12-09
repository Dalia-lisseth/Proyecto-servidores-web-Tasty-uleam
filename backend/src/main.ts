import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp, configureCors, setupSwagger } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  configureApp(app);
  configureCors(app);
  setupSwagger(app);

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
