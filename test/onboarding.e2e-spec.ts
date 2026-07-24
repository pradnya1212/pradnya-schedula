import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Doctor & Patient Onboarding (E2E)', () => {
  let app: INestApplication;

  let doctorToken: string;
  let patientToken: string;

  const timestamp = Date.now();
  const doctorEmail = `doctor.${timestamp}@hospital.com`;
  const patientEmail = `patient.${timestamp}@hospital.com`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('1. Authentication & Signup', () => {
    it('POST /auth/signup - Register DOCTOR user', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          email: doctorEmail,
          password: 'Password123!',
          role: 'DOCTOR',
        })
        .expect(201);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body.user.role).toBe('DOCTOR');
      doctorToken = res.body.accessToken;
    });

    it('POST /auth/signup - Register PATIENT user', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          email: patientEmail,
          password: 'Password123!',
          role: 'PATIENT',
        })
        .expect(201);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body.user.role).toBe('PATIENT');
      patientToken = res.body.accessToken;
    });

    it('GET /auth/me - Fetch user details with linked profile relations', async () => {
      const res = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${doctorToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('email', doctorEmail);
      expect(res.body).toHaveProperty('role', 'DOCTOR');
      expect(res.body).not.toHaveProperty('password');
    });
  });

  describe('2. Doctor Profile APIs', () => {
    it('GET /doctor/profile - Should return 404 if profile not yet created', async () => {
      const res = await request(app.getHttpServer())
        .get('/doctor/profile')
        .set('Authorization', `Bearer ${doctorToken}`)
        .expect(404);

      expect(res.body.message).toContain('Doctor profile not found');
    });

    it('POST /doctor/profile - Create Doctor Profile successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/doctor/profile')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          fullName: 'Dr. Gregory House',
          specialization: 'Diagnostic Medicine',
          experience: 20,
          qualification: 'MD',
          profileDetails: 'Head of Diagnostic Medicine at Princeton-Plainsboro Teaching Hospital.',
        })
        .expect(201);

      expect(res.body.fullName).toBe('Dr. Gregory House');
      expect(res.body.specialization).toBe('Diagnostic Medicine');
    });

    it('POST /doctor/profile - Prevent duplicate onboarding (409 Conflict)', async () => {
      const res = await request(app.getHttpServer())
        .post('/doctor/profile')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          fullName: 'Dr. Gregory House Duplicate',
          specialization: 'Cardiology',
          experience: 5,
          qualification: 'MD',
          profileDetails: 'Duplicate profile creation attempt.',
        })
        .expect(409);

      expect(res.body.message).toContain('already exists');
    });

    it('GET /doctor/profile - Fetch created Doctor Profile', async () => {
      const res = await request(app.getHttpServer())
        .get('/doctor/profile')
        .set('Authorization', `Bearer ${doctorToken}`)
        .expect(200);

      expect(res.body.fullName).toBe('Dr. Gregory House');
      expect(res.body.experience).toBe(20);
    });

    it('PATCH /doctor/profile - Update Doctor Profile fields', async () => {
      const res = await request(app.getHttpServer())
        .patch('/doctor/profile')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          experience: 21,
          specialization: 'Nephrology & Diagnostics',
        })
        .expect(200);

      expect(res.body.experience).toBe(21);
      expect(res.body.specialization).toBe('Nephrology & Diagnostics');
    });
  });

  describe('3. Patient Profile APIs', () => {
    it('GET /patient/profile - Should return 404 if profile not yet created', async () => {
      const res = await request(app.getHttpServer())
        .get('/patient/profile')
        .set('Authorization', `Bearer ${patientToken}`)
        .expect(404);

      expect(res.body.message).toContain('Patient profile not found');
    });

    it('POST /patient/profile - Create Patient Profile successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/patient/profile')
        .set('Authorization', `Bearer ${patientToken}`)
        .send({
          fullName: 'John Doe',
          age: 32,
          gender: 'Male',
          contactDetails: '+1 (555) 839-2049, john@example.com',
          basicHealthInfo: 'No known allergies. Normal Blood Pressure.',
        })
        .expect(201);

      expect(res.body.fullName).toBe('John Doe');
      expect(res.body.age).toBe(32);
    });

    it('POST /patient/profile - Prevent duplicate onboarding (409 Conflict)', async () => {
      const res = await request(app.getHttpServer())
        .post('/patient/profile')
        .set('Authorization', `Bearer ${patientToken}`)
        .send({
          fullName: 'John Doe Duplicate',
          age: 35,
          gender: 'Male',
          contactDetails: '+1 (555) 000-0000',
        })
        .expect(409);

      expect(res.body.message).toContain('already exists');
    });

    it('GET /patient/profile - Fetch created Patient Profile', async () => {
      const res = await request(app.getHttpServer())
        .get('/patient/profile')
        .set('Authorization', `Bearer ${patientToken}`)
        .expect(200);

      expect(res.body.fullName).toBe('John Doe');
      expect(res.body.contactDetails).toContain('john@example.com');
    });

    it('PATCH /patient/profile - Update Patient Profile fields', async () => {
      const res = await request(app.getHttpServer())
        .patch('/patient/profile')
        .set('Authorization', `Bearer ${patientToken}`)
        .send({
          age: 33,
          basicHealthInfo: 'Updated: Annual checkup completed cleanly.',
        })
        .expect(200);

      expect(res.body.age).toBe(33);
      expect(res.body.basicHealthInfo).toContain('Annual checkup completed');
    });
  });

  describe('4. Role Protection & Authorization Enforcement', () => {
    it('GET /doctor/profile - Patient role should be denied (403 Forbidden)', async () => {
      const res = await request(app.getHttpServer())
        .get('/doctor/profile')
        .set('Authorization', `Bearer ${patientToken}`)
        .expect(403);

      expect(res.body.message).toContain('Access denied');
    });

    it('POST /doctor/profile - Patient role creating Doctor profile should be denied (403 Forbidden)', async () => {
      await request(app.getHttpServer())
        .post('/doctor/profile')
        .set('Authorization', `Bearer ${patientToken}`)
        .send({
          fullName: 'Fake Doctor',
          specialization: 'None',
          experience: 0,
          qualification: 'None',
          profileDetails: 'Hacker attempt',
        })
        .expect(403);
    });

    it('GET /patient/profile - Doctor role should be denied (403 Forbidden)', async () => {
      const res = await request(app.getHttpServer())
        .get('/patient/profile')
        .set('Authorization', `Bearer ${doctorToken}`)
        .expect(403);

      expect(res.body.message).toContain('Access denied');
    });

    it('POST /patient/profile - Doctor role creating Patient profile should be denied (403 Forbidden)', async () => {
      await request(app.getHttpServer())
        .post('/patient/profile')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          fullName: 'Doctor as Patient',
          age: 40,
          gender: 'Male',
          contactDetails: 'Doctor phone',
        })
        .expect(403);
    });

    it('GET /doctor/profile - Missing Bearer Token should return 401 Unauthorized', async () => {
      await request(app.getHttpServer())
        .get('/doctor/profile')
        .expect(401);
    });

    it('POST /doctor/profile - Validation error for missing required fields (400 Bad Request)', async () => {
      await request(app.getHttpServer())
        .post('/doctor/profile')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          fullName: 'Incomplete Doctor',
        })
        .expect(400);
    });
  });
});
