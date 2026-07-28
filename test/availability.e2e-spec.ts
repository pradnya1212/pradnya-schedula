import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Doctor Availability E2E Tests', () => {
  let app: INestApplication;
  let doctorToken: string;
  let patientToken: string;
  let recurringSlotId: string;

  const timestamp = Date.now();
  const doctorEmail = `doc.avail.${timestamp}@hospital.com`;
  const patientEmail = `pat.avail.${timestamp}@hospital.com`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    // Register & Login Doctor
    await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({ email: doctorEmail, password: 'Password123!', role: 'DOCTOR' });

    const docLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: doctorEmail, password: 'Password123!' });

    doctorToken = docLoginRes.body.accessToken;

    // Create Doctor Profile
    await request(app.getHttpServer())
      .post('/api/doctor/profile')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        fullName: 'Dr. Test Availability',
        specialization: 'Cardiology',
        experience: 10,
        qualification: 'MBBS MD',
        profileDetails: 'Heart Specialist',
      });

    // Register & Login Patient
    await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({ email: patientEmail, password: 'Password123!', role: 'PATIENT' });

    const patLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: patientEmail, password: 'Password123!' });

    patientToken = patLoginRes.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Recurring Weekly Availability', () => {
    it('should allow Doctor to create recurring availability (Monday 10:00 - 13:00)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/doctor/availability')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          dayOfWeek: 'MONDAY',
          startTime: '10:00',
          endTime: '13:00',
        })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body.dayOfWeek).toBe('MONDAY');
      expect(res.body.startTime).toBe('10:00');
      expect(res.body.endTime).toBe('13:00');
      recurringSlotId = res.body.id;
    });

    it('should reject overlapping recurring slot (Monday 11:00 - 14:00)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/doctor/availability')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          dayOfWeek: 'MONDAY',
          startTime: '11:00',
          endTime: '14:00',
        })
        .expect(400);

      expect(res.body.message).toMatch(/overlaps/i);
    });

    it('should reject invalid time range (startTime >= endTime)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/doctor/availability')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          dayOfWeek: 'TUESDAY',
          startTime: '15:00',
          endTime: '12:00',
        })
        .expect(400);

      expect(res.body.message).toMatch(/earlier than endTime/i);
    });

    it('should allow Doctor to fetch all recurring availability slots', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/doctor/availability')
        .set('Authorization', `Bearer ${doctorToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });

    it('should allow Doctor to update a recurring availability slot', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/doctor/availability/${recurringSlotId}`)
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          startTime: '09:00',
          endTime: '12:00',
        })
        .expect(200);

      expect(res.body.startTime).toBe('09:00');
      expect(res.body.endTime).toBe('12:00');
    });

    it('should reject Patient role from managing availability (403 Forbidden)', async () => {
      await request(app.getHttpServer())
        .post('/api/doctor/availability')
        .set('Authorization', `Bearer ${patientToken}`)
        .send({
          dayOfWeek: 'MONDAY',
          startTime: '10:00',
          endTime: '13:00',
        })
        .expect(403);
    });
  });

  describe('Custom Date Availability (Override)', () => {
    it('should allow Doctor to set custom date override (2026-06-15)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/doctor/availability/override')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({
          date: '2026-06-15',
          startTime: '14:00',
          endTime: '16:00',
          isAvailable: true,
          reason: 'Custom Afternoon Hours',
        })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body.date).toBe('2026-06-15');
      expect(res.body.startTime).toBe('14:00');
      expect(res.body.endTime).toBe('16:00');
    });

    it('should return custom override schedule when querying for 2026-06-15', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/doctor/availability/date?date=2026-06-15')
        .set('Authorization', `Bearer ${doctorToken}`)
        .expect(200);

      expect(res.body.isCustomOverride).toBe(true);
      expect(res.body.availability.length).toBeGreaterThanOrEqual(1);
    });

    it('should fallback to recurring Monday schedule when querying for another Monday (e.g. 2026-06-22)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/doctor/availability/date?date=2026-06-22')
        .set('Authorization', `Bearer ${doctorToken}`)
        .expect(200);

      expect(res.body.isCustomOverride).toBe(false);
      expect(res.body.dayOfWeek).toBe('MONDAY');
    });
  });
});
