import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';

/** `service` is another backend service, not a person. */
export interface Caller {
  id: string;
  role: 'member' | 'admin' | 'service';
  name: string;
}

// Checks tokens issued by account-service. The signature is enough to trust
// them, so there is no call to account-service on each request.
@Injectable()
export class JwtAuth extends JwtBearerProvider<Caller> {
  constructor(registry: AuthenticationRegistry) {
    super({ key: process.env.JWT_SECRET!, audience: 'e-market' });
    registry.registerProvider(this);
  }

  validate({ sub, role, name }: JwtClaims): Caller | null {
    if (!sub) {
      return null;
    }
    return {
      id: sub,
      role: role === 'admin' || role === 'service' ? role : 'member',
      name: typeof name === 'string' ? name : 'Member',
    };
  }
}

export function requireRole(caller: Caller, role: Caller['role']): void {
  if (caller.role !== role) {
    throw new ForbiddenException('You are not allowed to do this.');
  }
}

// For a @Public() route that shows more to some people. An expired token counts
// as a visitor, because the frontend keeps sending the one it has saved.
@Injectable()
export class VisitorGuard implements CanActivate {
  constructor(private readonly jwtAuth: JwtAuth) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const result = await this.jwtAuth.authenticate(context).catch(() => null);
    context.switchToHttp().getRequest().visitor = result?.user ?? null;
    return true;
  }
}

/** The signed-in person on a VisitorGuard route, or null. */
export const Visitor = createParamDecorator(
  (_: unknown, context: ExecutionContext): Caller | null =>
    context.switchToHttp().getRequest().visitor,
);
