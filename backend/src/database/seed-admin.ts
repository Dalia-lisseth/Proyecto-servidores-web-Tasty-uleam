import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { Rol } from '../common/enums/rol.enum';
import { Usuario } from '../usuarios/entities/usuario.entity';
import dataSource from './data-source';

/**
 * Crea (o promueve) el usuario administrador.
 * El registro público NUNCA crea admins, por eso existe esta semilla.
 * Usa ADMIN_EMAIL y ADMIN_PASSWORD. Es idempotente: si el correo ya existe, solo lo promueve.
 */
export async function seedAdmin(ds: DataSource): Promise<void> {
  const email = (process.env.ADMIN_EMAIL ?? 'admin@tasty.uleam.edu.ec').toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 6) {
    throw new Error('Define ADMIN_PASSWORD (mínimo 6 caracteres)');
  }

  const repo = ds.getRepository(Usuario);
  const existente = await repo.findOneBy({ email });

  if (existente) {
    existente.rol = Rol.ADMIN;
    await repo.save(existente);
    console.log(`Usuario ${email} promovido a admin.`);
    return;
  }

  await repo.save(
    repo.create({
      nombre: 'Administrador',
      apellido: 'Tasty Uleam',
      email,
      telefono: '0000000000',
      password: await bcrypt.hash(password, 10),
      rol: Rol.ADMIN,
    }),
  );
  console.log(`Administrador ${email} creado.`);
}

// Ejecución directa: `npm run seed:admin`
if (require.main === module) {
  (async () => {
    await dataSource.initialize();
    try {
      await seedAdmin(dataSource);
    } finally {
      await dataSource.destroy();
    }
  })().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
