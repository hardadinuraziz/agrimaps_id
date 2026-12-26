import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import express from 'express';
import { AppModule } from './app.module.js';

config({ path: resolve(process.cwd(), '.env') });
config({
  path: resolve(dirname(fileURLToPath(import.meta.url)), '../../../.env'),
});

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use('/payments/webhook', express.raw({ type: 'application/json' }));

  app.enableCors({
    origin: true,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('AgriMap AI API')
    .setDescription('Agricultural land mapping and intelligence endpoints')
    .setVersion('1.0')
    .addTag('Auth')
    .addTag('Users')
    .addTag('Organizations')
    .addTag('Memberships')
    .addTag('Farms')
    .addTag('Fields')
    .addTag('GIS')
    .addTag('Measurements')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3000, '127.0.0.1');
}
await bootstrap();
