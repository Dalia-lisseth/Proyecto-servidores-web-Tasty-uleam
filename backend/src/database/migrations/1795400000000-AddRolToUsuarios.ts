import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRolToUsuarios1795400000000 implements MigrationInterface {
  name = 'AddRolToUsuarios1795400000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "usuarios" ADD "rol" character varying NOT NULL DEFAULT 'cliente'`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "usuarios" DROP COLUMN "rol"`);
  }
}
