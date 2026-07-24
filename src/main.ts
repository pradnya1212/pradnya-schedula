import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ensureDatabaseExists } from './config/database-init';

async function bootstrap() {
  // Automatically create PostgreSQL database if it does not exist
  await ensureDatabaseExists();

  const app = await NestFactory.create(AppModule);

  app.enableCors();
  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Hospital Management Backend running on http://localhost:${port}`);
  console.log(`💻 Onboarding Visual Portal available at http://localhost:${port}/app`);
}
bootstrap();
