import dataSource from './data-source';
import { seedAdmin } from './seed-admin';

/**
 * Inicialización de la base de datos para contenedores y despliegue:
 * aplica las migraciones pendientes y, si ADMIN_PASSWORD está definida,
 * crea o promueve al administrador. Es idempotente: se puede ejecutar en cada arranque.
 * Se ejecuta compilado (node), sin ts-node.
 */
async function main(): Promise<void> {
  await dataSource.initialize();

  try {
    const aplicadas = await dataSource.runMigrations();
    console.log(`Migraciones aplicadas: ${aplicadas.length}`);

    if (process.env.ADMIN_PASSWORD) {
      await seedAdmin(dataSource);
    } else {
      console.log('ADMIN_PASSWORD no definida: se omite la creación del administrador.');
    }
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error('Fallo al inicializar la base de datos:', error);
  process.exit(1);
});
