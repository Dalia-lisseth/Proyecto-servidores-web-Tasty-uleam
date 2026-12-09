// Se ejecuta antes de cargar AppModule: hace que ConfigModule lea .env.test
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'secreto-solo-para-pruebas-e2e';
process.env.CORS_ORIGINS = 'http://localhost:5173';
