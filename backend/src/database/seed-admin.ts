import * as bcrypt from 'bcryptjs';
import { Rol } from '../common/enums/rol.enum';
import { Usuario } from '../usuarios/entities/usuario.entity';
import dataSource from './data-source';

/**
 * Crea (o promueve) el usuario administrador.
 * El registro público NUNCA crea admins, por eso existe este script.
 * Uso: definir ADMIN_EMAIL y ADMIN_PASSWORD en .env y ejecutar `npm run seed:admin`.
 */
async function main(): Promise<void> {
  const email = (process.env.ADMIN_EMAIL ?? 'admin@tasty.uleam.edu.ec').toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 6) {
    throw new Error('Define ADMIN_PASSWORD (mínimo 6 caracteres) en el archivo .env');
  }

  await dataSource.initialize();
  const repo = dataSource.getRepository(Usuario);
  const existente = await repo.findOneBy({ email });

  if (existente) {
    existente.rol = Rol.ADMIN;
    await repo.save(existente);
    console.log(`Usuario ${email} promovido a admin.`);
  } else {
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

  await dataSource.destroy();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
