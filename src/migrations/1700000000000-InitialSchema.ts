import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

    await queryRunner.query(`DROP TABLE IF EXISTS "patient_profiles" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "doctor_profiles" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users" CASCADE;`);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "email" varchar NOT NULL CONSTRAINT "UQ_users_email" UNIQUE,
        "password" varchar NOT NULL,
        "role" varchar NOT NULL DEFAULT 'PATIENT',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "doctor_profiles" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL CONSTRAINT "UQ_doctor_profiles_userId" UNIQUE,
        "fullName" varchar NOT NULL,
        "specialization" varchar NOT NULL,
        "experience" integer NOT NULL,
        "qualification" varchar NOT NULL,
        "profileDetails" text NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        CONSTRAINT "FK_doctor_profiles_user" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "patient_profiles" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL CONSTRAINT "UQ_patient_profiles_userId" UNIQUE,
        "fullName" varchar NOT NULL,
        "age" integer NOT NULL,
        "gender" varchar NOT NULL,
        "contactDetails" varchar NOT NULL,
        "basicHealthInfo" text,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        CONSTRAINT "FK_patient_profiles_user" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "patient_profiles" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "doctor_profiles" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users" CASCADE;`);
  }
}
