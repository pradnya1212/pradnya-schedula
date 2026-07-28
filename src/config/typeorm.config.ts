import { DataSource, DataSourceOptions } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { DoctorProfile } from '../doctor/entities/doctor-profile.entity';
import { PatientProfile } from '../patient/entities/patient-profile.entity';
import { RecurringAvailability } from '../doctor/entities/recurring-availability.entity';
import { CustomAvailability } from '../doctor/entities/custom-availability.entity';
import { DoctorScheduleConfig } from '../doctor/entities/doctor-schedule-config.entity';
import { Appointment } from '../appointments/entities/appointment.entity';
import { InitialSchema1700000000000 } from '../migrations/1700000000000-InitialSchema';
import { DoctorAvailabilitySchema1700000000002 } from '../migrations/1700000000002-DoctorAvailabilitySchema';
import { AdvancedSchedulingSchema1700000000003 } from '../migrations/1700000000003-AdvancedSchedulingSchema';

export const typeOrmConfigOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'hospital-management',
  entities: [
    User,
    DoctorProfile,
    PatientProfile,
    RecurringAvailability,
    CustomAvailability,
    DoctorScheduleConfig,
    Appointment,
  ],
  migrations: [
    InitialSchema1700000000000,
    DoctorAvailabilitySchema1700000000002,
    AdvancedSchedulingSchema1700000000003,
  ],
  synchronize: false, // MANDATORY requirement: synchronize set to false
  migrationsRun: true,
  logging: false,
};

export const AppDataSource = new DataSource(typeOrmConfigOptions);
