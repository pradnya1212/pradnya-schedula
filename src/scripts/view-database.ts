import { Client } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

async function viewDatabaseContents() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'hospital-management',
  });

  try {
    await client.connect();
    console.log('\n======================================================');
    console.log('📊 HOSPITAL MANAGEMENT DATABASE CONTENTS');
    console.log('======================================================\n');

    console.log('👤 USERS TABLE ("users"):');
    const users = await client.query('SELECT id, email, role, "createdAt" FROM users ORDER BY "createdAt" DESC;');
    console.table(users.rows);

    console.log('\n🩺 DOCTOR PROFILES TABLE ("doctor_profiles"):');
    const doctors = await client.query('SELECT id, "userId", "fullName", specialization, experience, qualification FROM doctor_profiles;');
    console.table(doctors.rows);

    console.log('\n🩺 PATIENT PROFILES TABLE ("patient_profiles"):');
    const patients = await client.query('SELECT id, "userId", "fullName", age, gender, "contactDetails" FROM patient_profiles;');
    console.table(patients.rows);

    console.log('\n======================================================\n');
  } catch (error) {
    console.error('❌ Error reading database:', error.message);
  } finally {
    await client.end();
  }
}

viewDatabaseContents();
