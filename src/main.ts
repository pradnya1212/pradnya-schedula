import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ensureDatabaseExists } from './config/database-init';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  // Automatically create PostgreSQL database if it does not exist
  await ensureDatabaseExists();

  const app = await NestFactory.create(AppModule);

  // Enable full CORS for Hoppscotch web app & browser clients
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  app.setGlobalPrefix('api');

  app.useGlobalFilters(new AllExceptionsFilter());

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
  console.log(`🚀 Hospital Management Backend running on http://localhost:${port}/api`);
}
bootstrap();
