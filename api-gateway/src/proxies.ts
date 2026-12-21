import { Logger } from '@nestjs/common';
import { createProxyMiddleware } from 'http-proxy-middleware';
import type { Response } from 'express';
import { ROUTES, targetOf } from './routes';

const logger = new Logger('Proxy');

// One proxy per service. WebSockets are enabled so the chat connection passes through too.
export function buildProxies() {
  return ROUTES.map((route) => {
    const proxy = createProxyMiddleware({
      target: targetOf(route),
      changeOrigin: true,
      ws: true,
      // Tells the service the request came through the gateway, so it is not counted twice.
      headers: { 'x-bidz-gateway': '1' },
      pathFilter: route.prefixes,
      on: {
        // The gateway alone decides CORS; a service's own header would override it.
        proxyRes: (proxyRes) => {
          for (const h of Object.keys(proxyRes.headers)) if (h.startsWith('access-control-')) delete proxyRes.headers[h];
        },
        error: (error, _req, res) => {
          logger.warn(`${route.name} service did not answer: ${(error as Error).message}`);
          // For WebSocket errors "res" is a socket, which has no status method.
          if (typeof (res as Response).status === 'function') {
            (res as Response).status(502).json({ statusCode: 502, message: `The ${route.name} service is not reachable right now.` });
          }
        },
      },
    });
    return { route, proxy };
  });
}
