import { MigrationInterface, QueryRunner } from 'typeorm';

export class AdvancedSchedulingSchema1700000000003 implements MigrationInterface {
  name = 'AdvancedSchedulingSchema1700000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "appointments" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "doctor_schedule_config" CASCADE;`);

    // Create doctor_schedule_config table
    await queryRunner.query(`
      CREATE TABLE "doctor_schedule_config" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "doctorId" uuid NOT NULL CONSTRAINT "UQ_doctor_schedule_config_doctor" UNIQUE,
        "schedulingType" varchar NOT NULL DEFAULT 'STREAM',
        "slotDuration" integer NOT NULL DEFAULT 15,
        "bufferTime" integer NOT NULL DEFAULT 0,
        "maxCapacity" integer NOT NULL DEFAULT 5,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        CONSTRAINT "FK_doctor_schedule_config_doctor" FOREIGN KEY ("doctorId") REFERENCES "doctor_profiles" ("id") ON DELETE CASCADE
      );
    `);

    // Create appointments table
    await queryRunner.query(`
      CREATE TABLE "appointments" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "doctorId" uuid NOT NULL,
        "patientId" uuid NOT NULL,
        "schedulingType" varchar NOT NULL,
        "date" date NOT NULL,
        "startTime" varchar(10) NOT NULL,
        "endTime" varchar(10) NOT NULL,
        "tokenNumber" integer,
        "status" varchar NOT NULL DEFAULT 'BOOKED',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        CONSTRAINT "FK_appointments_doctor" FOREIGN KEY ("doctorId") REFERENCES "doctor_profiles" ("id") ON DELETE CASCADE,
        CONSTRAINT "FK_appointments_patient" FOREIGN KEY ("patientId") REFERENCES "patient_profiles" ("id") ON DELETE CASCADE
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "appointments" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "doctor_schedule_config" CASCADE;`);
  }
}
