import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // The browser calls this service directly, so the frontend address must be allowed.
  let frontendUrl = process.env.FRONTEND_URL;
  if (!frontendUrl) {
    frontendUrl = 'http://localhost:3000';
  }
  app.enableCors({ origin: frontendUrl });

  // The frontend expects the Administration service on port 3007.
  let port = 3007;
  if (process.env.PORT) {
    port = Number(process.env.PORT);
  }

  await app.listen(port);
}

void bootstrap();
