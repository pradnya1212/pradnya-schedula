import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { typeOrmConfigOptions } from './config/typeorm.config';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { DoctorModule } from './doctor/doctor.module';
import { PatientModule } from './patient/patient.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(typeOrmConfigOptions),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'src', 'public'),
      serveRoot: '/app',
      exclude: ['/api/(.*)', '/auth/(.*)', '/doctor/(.*)', '/patient/(.*)'],
    }),
    AuthModule,
    UsersModule,
    DoctorModule,
    PatientModule,
  ],
})
export class AppModule {}
