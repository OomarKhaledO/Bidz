import { Controller, Get } from '@nestjs/common';
import { ROUTES, targetOf } from './routes';

@Controller()
export class HealthController {
  @Get()
  info() {
    return {
      name: 'Bidz API gateway',
      routes: ROUTES.map((r) => ({ service: r.name, prefixes: r.prefixes })),
    };
  }

  // Asks every service if it answers. Any HTTP answer (even 401) means the service is up.
  @Get('health')
  async health() {
    const services: Record<string, 'up' | 'down'> = {};
    await Promise.all(
      ROUTES.map(async (route) => {
        try {
          await fetch(targetOf(route) + '/', { signal: AbortSignal.timeout(2000) });
          services[route.name] = 'up';
        } catch (error) {
          services[route.name] = 'down';
        }
      }),
    );
    const allUp = Object.values(services).every((s) => s === 'up');
    return { status: allUp ? 'ok' : 'degraded', services };
  }
}
