import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Advanced Scheduling (Stream & Wave) E2E Tests', () => {
  jest.setTimeout(60000);

  let app: INestApplication;
  let streamDocToken: string;
  let waveDocToken: string;
  let streamDocProfileId: string;
  let waveDocProfileId: string;
  let patient1Token: string;
  let patient2Token: string;

  const timestamp = Date.now();
  const streamDocEmail = `doc.stream.${timestamp}@hospital.com`;
  const waveDocEmail = `doc.wave.${timestamp}@hospital.com`;
  const patient1Email = `pat.sched1.${timestamp}@hospital.com`;
  const patient2Email = `pat.sched2.${timestamp}@hospital.com`;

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

    // Register & Login Stream Doctor
    await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({ email: streamDocEmail, password: 'Password123!', role: 'DOCTOR' });

    const streamLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: streamDocEmail, password: 'Password123!' });
    streamDocToken = streamLogin.body.accessToken;

    const streamProf = await request(app.getHttpServer())
      .post('/api/doctor/profile')
      .set('Authorization', `Bearer ${streamDocToken}`)
      .send({
        fullName: 'Dr. Stream Specialist',
        specialization: 'Psychologist',
        experience: 12,
        qualification: 'Ph.D. Psychology',
        profileDetails: 'Detailed consultations',
      });
    streamDocProfileId = streamProf.body.id;

    // Register & Login Wave Doctor
    await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({ email: waveDocEmail, password: 'Password123!', role: 'DOCTOR' });

    const waveLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: waveDocEmail, password: 'Password123!' });
    waveDocToken = waveLogin.body.accessToken;

    const waveProf = await request(app.getHttpServer())
      .post('/api/doctor/profile')
      .set('Authorization', `Bearer ${waveDocToken}`)
      .send({
        fullName: 'Dr. Wave OPD',
        specialization: 'General Physician',
        experience: 15,
        qualification: 'MBBS',
        profileDetails: 'OPD High Volume Clinic',
      });
    waveDocProfileId = waveProf.body.id;

    // Register & Login Patient 1
    await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({ email: patient1Email, password: 'Password123!', role: 'PATIENT' });

    const pat1Login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: patient1Email, password: 'Password123!' });
    patient1Token = pat1Login.body.accessToken;

    await request(app.getHttpServer())
      .post('/api/patient/profile')
      .set('Authorization', `Bearer ${patient1Token}`)
      .send({
        fullName: 'Patient One',
        age: 28,
        gender: 'Male',
        contactDetails: '9876543210',
      });

    // Register & Login Patient 2
    await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({ email: patient2Email, password: 'Password123!', role: 'PATIENT' });

    const pat2Login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: patient2Email, password: 'Password123!' });
    patient2Token = pat2Login.body.accessToken;

    await request(app.getHttpServer())
      .post('/api/patient/profile')
      .set('Authorization', `Bearer ${patient2Token}`)
      .send({
        fullName: 'Patient Two',
        age: 30,
        gender: 'Female',
        contactDetails: '9988776655',
      });
  }, 30000);

  afterAll(async () => {
    await app.close();
  });

  describe('1. Stream Scheduling (Exact Time Slots + Buffer)', () => {
    it('should configure Doctor for STREAM mode with 15m slot duration and 5m buffer', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/doctor/schedule-config')
        .set('Authorization', `Bearer ${streamDocToken}`)
        .send({
          schedulingType: 'STREAM',
          slotDuration: 15,
          bufferTime: 5,
        })
        .expect(201);

      expect(res.body.schedulingType).toBe('STREAM');
      expect(res.body.slotDuration).toBe(15);
      expect(res.body.bufferTime).toBe(5);
    });

    it('should set doctor availability (Monday 10:00 - 11:00)', async () => {
      await request(app.getHttpServer())
        .post('/api/doctor/availability')
        .set('Authorization', `Bearer ${streamDocToken}`)
        .send({
          dayOfWeek: 'MONDAY',
          startTime: '10:00',
          endTime: '11:00',
        })
        .expect(201);
    });

    it('should allow Patient to fetch STREAM schedule and see generated slots (10:00-10:15, 10:20-10:35, 10:40-10:55)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/doctor/${streamDocProfileId}/schedule?date=2027-06-21`) // 2027-06-21 is a Monday
        .expect(200);

      expect(res.body.schedulingType).toBe('STREAM');
      expect(res.body.slots.length).toBe(3);
      expect(res.body.slots[0]).toEqual({ startTime: '10:00', endTime: '10:15', isBooked: false });
      expect(res.body.slots[1]).toEqual({ startTime: '10:20', endTime: '10:35', isBooked: false });
      expect(res.body.slots[2]).toEqual({ startTime: '10:40', endTime: '10:55', isBooked: false });
    });

    it('should allow Patient 1 to book STREAM slot (10:00 - 10:15)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/appointments/book')
        .set('Authorization', `Bearer ${patient1Token}`)
        .send({
          doctorId: streamDocProfileId,
          date: '2027-06-21',
          startTime: '10:00',
          endTime: '10:15',
        })
        .expect(201);

      expect(res.body.schedulingType).toBe('STREAM');
      expect(res.body.startTime).toBe('10:00');
      expect(res.body.endTime).toBe('10:15');
      expect(res.body.tokenNumber).toBeNull();
    });

    it('should reject double booking of the same STREAM slot (409 Conflict)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/appointments/book')
        .set('Authorization', `Bearer ${patient2Token}`)
        .send({
          doctorId: streamDocProfileId,
          date: '2027-06-21',
          startTime: '10:00',
          endTime: '10:15',
        })
        .expect(409);

      expect(res.body.message).toMatch(/already booked/i);
    });
  });

  describe('2. Wave Scheduling (Token-Based + Capacity Limit)', () => {
    it('should configure Doctor for WAVE mode with maxCapacity = 2', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/doctor/schedule-config')
        .set('Authorization', `Bearer ${waveDocToken}`)
        .send({
          schedulingType: 'WAVE',
          maxCapacity: 2,
        })
        .expect(201);

      expect(res.body.schedulingType).toBe('WAVE');
      expect(res.body.maxCapacity).toBe(2);
    });

    it('should set wave doctor availability (Tuesday 10:00 - 11:00)', async () => {
      await request(app.getHttpServer())
        .post('/api/doctor/availability')
        .set('Authorization', `Bearer ${waveDocToken}`)
        .send({
          dayOfWeek: 'TUESDAY',
          startTime: '10:00',
          endTime: '11:00',
        })
        .expect(201);
    });

    it('should return WAVE token availability status (Available: 2/2)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/doctor/${waveDocProfileId}/schedule?date=2027-06-22`) // 2027-06-22 is a Tuesday
        .expect(200);

      expect(res.body.schedulingType).toBe('WAVE');
      expect(res.body.maxCapacity).toBe(2);
      expect(res.body.bookedCount).toBe(0);
      expect(res.body.availableCapacity).toBe(2);
      expect(res.body.isFull).toBe(false);
    });

    it('should assign Token 1 to Patient 1 on booking', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/appointments/book')
        .set('Authorization', `Bearer ${patient1Token}`)
        .send({
          doctorId: waveDocProfileId,
          date: '2027-06-22',
          startTime: '10:00',
          endTime: '11:00',
        })
        .expect(201);

      expect(res.body.schedulingType).toBe('WAVE');
      expect(res.body.tokenNumber).toBe(1);
    });

    it('should assign Token 2 to Patient 2 on booking', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/appointments/book')
        .set('Authorization', `Bearer ${patient2Token}`)
        .send({
          doctorId: waveDocProfileId,
          date: '2027-06-22',
          startTime: '10:00',
          endTime: '11:00',
        })
        .expect(201);

      expect(res.body.schedulingType).toBe('WAVE');
      expect(res.body.tokenNumber).toBe(2);
    });

    it('should reject further bookings when WAVE is at full capacity (400 Bad Request)', async () => {
      // Register third patient
      const pat3Email = `pat.sched3.${timestamp}@hospital.com`;
      await request(app.getHttpServer())
        .post('/api/auth/signup')
        .send({ email: pat3Email, password: 'Password123!', role: 'PATIENT' });

      const pat3Login = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: pat3Email, password: 'Password123!' });

      await request(app.getHttpServer())
        .post('/api/patient/profile')
        .set('Authorization', `Bearer ${pat3Login.body.accessToken}`)
        .send({ fullName: 'Patient Three', age: 35, gender: 'Male', contactDetails: '1122334455' });

      const res = await request(app.getHttpServer())
        .post('/api/appointments/book')
        .set('Authorization', `Bearer ${pat3Login.body.accessToken}`)
        .send({
          doctorId: waveDocProfileId,
          date: '2027-06-22',
          startTime: '10:00',
          endTime: '11:00',
        })
        .expect(400);

      expect(res.body.message).toMatch(/full capacity/i);
    });
  });
});
