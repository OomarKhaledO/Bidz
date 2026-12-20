import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { NextFunction, Request, Response } from 'express';
import { ROUTES, targetOf } from './routes';

const logger = new Logger('TrafficReporter');

// Decides if a request is "critical" and why. Plain reading (browsing, searching) is not reported,
// otherwise the admin's screen would be full of noise.
export function classify(method: string, path: string, status: number, blocked: boolean): string | null {
  if (blocked) return 'Blocked internal path';
  if (status >= 500) return 'Server error';
  if (status === 429) return 'Rate limited';
  if (status === 401 || status === 403) return 'Access refused';
  if (status >= 400) return 'Rejected request';
  if (method === 'GET' || method === 'OPTIONS') return null;
  if (path.startsWith('/auth')) return 'Sign-in or sign-up';
  if (path.startsWith('/balance')) return 'Credits changed';
  if (path.startsWith('/offers')) return 'Offer action';
  if (path.startsWith('/deals')) return 'Deal action';
  if (path.startsWith('/reports')) return 'Listing report';
  if (path.startsWith('/admin')) return 'Admin action';
  return null;
}

const serviceOf = (path: string) => ROUTES.find((r) => r.prefixes.some((p) => path.startsWith(p)))?.name ?? 'gateway';

// For every finished request: if it is critical, tell the Administration service (fire and forget).
// A failure here must never slow down or break the real request.
export function trafficReporter(jwt: JwtService) {
  const admin = ROUTES.find((r) => r.name === 'administration')!;
  return (req: Request, res: Response, next: NextFunction) => {
    const started = Date.now();
    res.on('finish', () => {
      const path = req.originalUrl.split('?')[0];
      if (path.startsWith('/admin/traffic') || path === '/health') return;
      const reason = classify(req.method, path, res.statusCode, res.locals.blocked === true);
      if (!reason) return;

      void (async () => {
        try {
          const token = await jwt.signAsync({ sub: 'gateway', role: 'service' }, { expiresIn: '1m' });
          await fetch(targetOf(admin) + '/admin/traffic/ingest', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
            body: JSON.stringify({
              method: req.method,
              path,
              status: res.statusCode,
              milliseconds: Date.now() - started,
              user: res.locals.userId,
              service: serviceOf(path),
              reason,
            }),
            signal: AbortSignal.timeout(3000),
          });
        } catch (error) {
          logger.warn('Could not report traffic to the Administration service.');
        }
      })();
    });
    next();
  };
}
