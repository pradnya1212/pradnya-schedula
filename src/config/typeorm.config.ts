import { DataSource, DataSourceOptions } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { DoctorProfile } from '../doctor/entities/doctor-profile.entity';
import { PatientProfile } from '../patient/entities/patient-profile.entity';
import { InitialSchema1700000000000 } from '../migrations/1700000000000-InitialSchema';

export const typeOrmConfigOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'hospital-management',
  entities: [User, DoctorProfile, PatientProfile],
  migrations: [InitialSchema1700000000000],
  synchronize: false, // MANDATORY requirement: synchronize set to false
  migrationsRun: true,
  logging: false,
};

export const AppDataSource = new DataSource(typeOrmConfigOptions);
