import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  // Rejects bad input with a 400 and a readable message.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, stopAtFirstError: true }));
  app.enableCors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:3000' });
  await app.listen(process.env.PORT ?? 3003);
}

void bootstrap();
