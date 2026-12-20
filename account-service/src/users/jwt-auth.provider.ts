import { ForbiddenException, Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { UserRole } from './user.schema';
import { UsersService } from './users.service';

/** `service` is another backend service, not a person. */
export interface Caller {
  id: string;
  role: UserRole | 'service';
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: Caller;
    refreshTokens: false;
  }
}

@Injectable()
export class JwtAuth extends JwtBearerProvider<Caller> {
  constructor(
    private readonly usersService: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async validate({ sub, role }: JwtClaims): Promise<Caller | null> {
    if (!sub) {
      return null;
    }
    if (role === 'service') {
      return { id: sub, role: 'service' };
    }
    // The role comes from the database, so a change applies right away here.
    const user = await this.usersService.findById(sub);
    return user?.status === 'active' ? { id: user.id, role: user.role } : null;
  }
}

export function requireRole(caller: Caller, role: Caller['role']): void {
  if (caller.role !== role) {
    throw new ForbiddenException('You are not allowed to do this.');
  }
}
