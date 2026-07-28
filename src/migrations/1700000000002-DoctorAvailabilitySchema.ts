import { MigrationInterface, QueryRunner } from 'typeorm';

export class DoctorAvailabilitySchema1700000000002 implements MigrationInterface {
  name = 'DoctorAvailabilitySchema1700000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop existing tables if present
    await queryRunner.query(`DROP TABLE IF EXISTS "custom_availability" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "recurring_availability" CASCADE;`);

    // Create recurring_availability table
    await queryRunner.query(`
      CREATE TABLE "recurring_availability" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "doctorId" uuid NOT NULL,
        "dayOfWeek" varchar NOT NULL,
        "startTime" varchar(10) NOT NULL,
        "endTime" varchar(10) NOT NULL,
        "isAvailable" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        CONSTRAINT "FK_recurring_availability_doctor" FOREIGN KEY ("doctorId") REFERENCES "doctor_profiles" ("id") ON DELETE CASCADE
      );
    `);

    // Create custom_availability table
    await queryRunner.query(`
      CREATE TABLE "custom_availability" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "doctorId" uuid NOT NULL,
        "date" date NOT NULL,
        "startTime" varchar(10),
        "endTime" varchar(10),
        "isAvailable" boolean NOT NULL DEFAULT true,
        "reason" text,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        CONSTRAINT "FK_custom_availability_doctor" FOREIGN KEY ("doctorId") REFERENCES "doctor_profiles" ("id") ON DELETE CASCADE
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "custom_availability" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "recurring_availability" CASCADE;`);
  }
}
