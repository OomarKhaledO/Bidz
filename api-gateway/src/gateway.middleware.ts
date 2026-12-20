import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { NextFunction, Request, Response } from 'express';
import { INTERNAL_PATHS, PUBLIC_PATHS } from './routes';

const logger = new Logger('Gateway');

const send = (res: Response, status: number, message: string) => res.status(status).json({ statusCode: status, message });

// Prints one line per request: method, path, status, time.
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const started = Date.now();
  res.on('finish', () => logger.log(`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${Date.now() - started}ms`));
  next();
}

// A simple limit per client address: at most `limit` requests per minute.
// shortcut: counts live in memory, so it is per gateway instance; use Redis if the gateway is scaled out.
export function rateLimiter(limit: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt < now) {
      entry = { count: 0, resetAt: now + 60_000 };
      hits.set(key, entry);
    }
    entry.count++;
    if (entry.count > limit) return send(res, 429, 'Too many requests. Please wait a minute.');
    next();
  };
}

// Refuses the internal service-to-service paths from outside.
export function blockInternal(req: Request, res: Response, next: NextFunction) {
  const path = req.path;
  if (INTERNAL_PATHS.some((p) => p.test(path))) {
    res.locals.blocked = true; // the traffic reporter shows this to the admin
    return send(res, 404, 'Not found.');
  }
  next();
}

// Early check: a protected route without a valid token is refused here, before it reaches a service.
// The services still check the token themselves, so this is a second lock, not the only one.
export function requireToken(jwt: JwtService) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'OPTIONS' || PUBLIC_PATHS.some((p) => p.test(req.path))) return next();

    const parts = (req.headers.authorization ?? '').split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return send(res, 401, 'Sign in first.');
    try {
      const payload = await jwt.verifyAsync<{ sub?: string }>(parts[1]);
      res.locals.userId = payload.sub;
    } catch (error) {
      return send(res, 401, 'Your session is not valid. Sign in again.');
    }
    next();
  };
}
