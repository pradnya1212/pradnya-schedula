import { Client } from 'pg';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';

dotenv.config();

async function seedDatabase() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'hospital-management',
  });

  try {
    await client.connect();
    console.log('🔄 Connecting to PostgreSQL database to seed sample data...');

    const hashedPassword = await bcrypt.hash('Password@123', 10);

    // Insert Doctor User 1
    const docRes1 = await client.query(
      `INSERT INTO users (email, password, role) VALUES ($1, $2, $3) RETURNING id;`,
      ['doctor@gmail.com', hashedPassword, 'DOCTOR'],
    );
    const doc1Id = docRes1.rows[0].id;

    // Insert Doctor Profile 1
    const docProfRes1 = await client.query(
      `INSERT INTO doctor_profiles ("userId", "fullName", specialization, experience, qualification, "profileDetails") 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id;`,
      [
        doc1Id,
        'Dr. Rahul Sharma',
        'Cardiologist',
        12,
        'MBBS MD DM',
        'Senior Heart Specialist with 12+ years experience in interventional cardiology.',
      ],
    );
    const docProf1Id = docProfRes1.rows[0].id;

    // Recurring Slots for Doctor 1 (Monday 10:00 - 13:00, Tuesday 14:00 - 17:00)
    await client.query(
      `INSERT INTO recurring_availability ("doctorId", "dayOfWeek", "startTime", "endTime", "isAvailable")
       VALUES ($1, 'MONDAY', '10:00', '13:00', true),
              ($1, 'TUESDAY', '14:00', '17:00', true);`,
      [docProf1Id],
    );

    // Custom Date Override for Doctor 1 (2026-06-15 -> 14:00 - 16:00)
    await client.query(
      `INSERT INTO custom_availability ("doctorId", date, "startTime", "endTime", "isAvailable", reason)
       VALUES ($1, '2026-06-15', '14:00', '16:00', true, 'Special Afternoon Clinic');`,
      [docProf1Id],
    );

    // Insert Doctor User 2
    const docRes2 = await client.query(
      `INSERT INTO users (email, password, role) VALUES ($1, $2, $3) RETURNING id;`,
      ['dr.anand@hospital.com', hashedPassword, 'DOCTOR'],
    );
    const doc2Id = docRes2.rows[0].id;

    // Insert Doctor Profile 2
    await client.query(
      `INSERT INTO doctor_profiles ("userId", "fullName", specialization, experience, qualification, "profileDetails") 
       VALUES ($1, $2, $3, $4, $5, $6);`,
      [
        doc2Id,
        'Dr. Anand Verma',
        'Neurologist',
        15,
        'MBBS MD (Neuro)',
        'Consultant Neurologist specializing in brain and spine treatments.',
      ],
    );

    // Insert Patient User 1
    const patRes1 = await client.query(
      `INSERT INTO users (email, password, role) VALUES ($1, $2, $3) RETURNING id;`,
      ['patient@gmail.com', hashedPassword, 'PATIENT'],
    );
    const pat1Id = patRes1.rows[0].id;

    // Insert Patient Profile 1
    await client.query(
      `INSERT INTO patient_profiles ("userId", "fullName", age, gender, "contactDetails", "basicHealthInfo") 
       VALUES ($1, $2, $3, $4, $5, $6);`,
      [
        pat1Id,
        'Amit Kumar',
        29,
        'Male',
        '9876543210',
        'No known drug allergies. Regular blood pressure checkup.',
      ],
    );

    console.log('\n======================================================');
    console.log('✅ SAMPLE DATA POPULATED SUCCESSFULLY!');
    console.log('   - Doctor & Patient Accounts + Profiles');
    console.log('   - Recurring Availability Slots (Monday & Tuesday)');
    console.log('   - Custom Date Availability Override (2026-06-15)');
    console.log('======================================================\n');
  } catch (error) {
    console.error('❌ Error seeding database:', error.message);
  } finally {
    await client.end();
  }
}

seedDatabase();
