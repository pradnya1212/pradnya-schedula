import { Client } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

async function forceRecreateSchema() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'hospital-management',
  });

  try {
    await client.connect();
    console.log('🔄 Connecting to PostgreSQL database "hospital-management"...');

    console.log('🔨 Ensuring UUID extension...');
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');

    console.log('🧹 Dropping existing tables if any...');
    await client.query('DROP TABLE IF EXISTS "appointments" CASCADE;');
    await client.query('DROP TABLE IF EXISTS "doctor_schedule_config" CASCADE;');
    await client.query('DROP TABLE IF EXISTS "custom_availability" CASCADE;');
    await client.query('DROP TABLE IF EXISTS "recurring_availability" CASCADE;');
    await client.query('DROP TABLE IF EXISTS "patient_profiles" CASCADE;');
    await client.query('DROP TABLE IF EXISTS "doctor_profiles" CASCADE;');
    await client.query('DROP TABLE IF EXISTS "users" CASCADE;');
    await client.query('DROP TABLE IF EXISTS "migrations" CASCADE;');

    console.log('📦 Creating "users" table...');
    await client.query(`
      CREATE TABLE "users" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "email" varchar NOT NULL CONSTRAINT "UQ_users_email" UNIQUE,
        "password" varchar NOT NULL,
        "role" varchar NOT NULL DEFAULT 'PATIENT',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);

    console.log('🩺 Creating "doctor_profiles" table...');
    await client.query(`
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

    console.log('🩺 Creating "patient_profiles" table...');
    await client.query(`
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

    console.log('📅 Creating "recurring_availability" table...');
    await client.query(`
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

    console.log('📅 Creating "custom_availability" table...');
    await client.query(`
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

    console.log('⚙️ Creating "doctor_schedule_config" table...');
    await client.query(`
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

    console.log('🎫 Creating "appointments" table...');
    await client.query(`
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

    console.log('\n======================================================');
    console.log('✅ ALL 7 TABLES CREATED SUCCESSFULLY IN POSTGRESQL!');
    console.log('======================================================\n');
  } catch (error) {
    console.error('❌ Error recreating schema:', error.message);
  } finally {
    await client.end();
  }
}

forceRecreateSchema();
