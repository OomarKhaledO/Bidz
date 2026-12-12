import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';

export interface SignedInUser {
  id: string;
}

// Checks tokens issued by account-service. The signature is enough to trust
// them, so there is no call to account-service on each request.
@Injectable()
export class JwtAuth extends JwtBearerProvider<SignedInUser> {
  constructor(registry: AuthenticationRegistry) {
    super({
      key: process.env.JWT_SECRET!,
      issuer: 'account-service',
      audience: 'e-market',
    });
    registry.registerProvider(this);
  }

  validate({ sub }: JwtClaims): SignedInUser | null {
    return sub ? { id: sub } : null;
  }
}
