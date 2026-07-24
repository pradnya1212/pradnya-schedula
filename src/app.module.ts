import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { typeOrmConfigOptions } from './config/typeorm.config';
import { AuthModule } from './auth/auth.module';
import { DoctorModule } from './doctor/doctor.module';
import { PatientModule } from './patient/patient.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(typeOrmConfigOptions),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'src', 'public'),
      serveRoot: '/app',
      exclude: ['/auth/(.*)', '/doctor/(.*)', '/patient/(.*)'],
    }),
    AuthModule,
    DoctorModule,
    PatientModule,
  ],
})
export class AppModule {}
