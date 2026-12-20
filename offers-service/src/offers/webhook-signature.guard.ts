import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';

// Webhook security: the Deal service signs the exact request body with a secret that only
// the two services know (HMAC-SHA256) and sends the result in the "x-signature" header.
// A request with a missing or wrong signature is refused, so nobody else can mark offers as completed.
@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ rawBody?: Buffer; headers: Record<string, string | undefined> }>();
    const given = request.headers['x-signature'] ?? '';
    const expected = createHmac('sha256', this.config.get<string>('WEBHOOK_SECRET') ?? '')
      .update(request.rawBody ?? '')
      .digest('hex');

    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid webhook signature.');
    }
    return true;
  }
}
