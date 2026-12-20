import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { TrafficService } from './traffic.service';

// For every request this does two things:
//   1. writes one line in the log, for example: GET /admin/stats 200 12ms
//   2. gives the same information to the TrafficService, which shows it live to the admin.
//
// This is a middleware (and not an interceptor) on purpose. A middleware runs before
// the guards, so it also sees the requests that a guard refuses (401 and 403) and the
// routes that do not exist (404). An interceptor never sees those.
@Injectable()
export class TrafficMiddleware implements NestMiddleware {
  private readonly logger = new Logger('Traffic');

  constructor(private readonly trafficService: TrafficService) {}

  use(request: any, response: any, next: () => void) {
    const startTime = Date.now();
    const path = String(request.originalUrl);

    // The traffic routes are not counted. Otherwise every event on the stream
    // would create a new event, again and again. Browser checks (OPTIONS) are skipped too.
    if (request.method === 'OPTIONS' || path.startsWith('/admin/traffic')) {
      next();
      return;
    }

    // A request that came through the API gateway is reported by the gateway, which also knows
    // the service and the reason. Recording it here too would show it twice.
    const throughGateway = request.headers['x-bidz-gateway'] === '1';

    // The status is only known after the answer was sent, so we wait for that.
    response.on('finish', () => {
      const milliseconds = Date.now() - startTime;
      const status = Number(response.statusCode);

      const line = request.method + ' ' + path + ' ' + status + ' ' + milliseconds + 'ms';
      this.logger.log(line);

      // The guard has put the user on the request, when the token was valid.
      let user: string | null = null;
      if (request.user && request.user.sub) {
        user = String(request.user.sub);
      }
      if (!throughGateway) {
        this.trafficService.record(request.method, path, status, milliseconds, user, 'administration');
      }
    });

    next();
  }
}
