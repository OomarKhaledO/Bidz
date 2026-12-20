import { NestFactory } from '@nestjs/core';
import type { IncomingMessage } from 'node:http';
import type { Socket } from 'node:net';
import { JwtService } from '@nestjs/jwt';
import { AppModule } from './app.module';
import { blockInternal, rateLimiter, requestLogger, requireToken } from './gateway.middleware';
import { buildProxies } from './proxies';
import { trafficReporter } from './traffic-reporter';

async function bootstrap() {
  // The proxy forwards the raw request, so Nest must not read the body first.
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  // Behind a host's proxy (Render) the real visitor address is in a header; without this every
  // visitor would share one rate limit.
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // Order matters: CORS, log, limit, block internal paths, check the token, then forward.
  app.enableCors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:3000' });
  app.use(requestLogger);
  app.use(trafficReporter(app.get(JwtService)));
  app.use(rateLimiter(Number(process.env.RATE_LIMIT_PER_MINUTE ?? 600)));
  app.use(blockInternal);
  app.use(requireToken(app.get(JwtService)));

  const proxies = buildProxies();
  for (const { proxy } of proxies) app.use(proxy);

  const port = Number(process.env.PORT ?? 8080);
  const server = await app.listen(port);

  // WebSocket connections arrive as an "upgrade" request: hand them to the chat proxy.
  server.on('upgrade', (req: IncomingMessage, socket: Socket, head: Buffer) => {
    const match = proxies.find(({ route }) => route.prefixes.some((p) => req.url?.startsWith(p)));
    match?.proxy.upgrade?.(req, socket, head);
  });
}

void bootstrap();
