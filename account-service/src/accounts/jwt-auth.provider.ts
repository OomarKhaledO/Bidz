import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { Account } from './account.entity';
import { AccountsService } from './accounts.service';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: Account;
    refreshTokens: false;
  }
}

@Injectable()
export class JwtAuth extends JwtBearerProvider<Account> {
  constructor(
    private readonly accountsService: AccountsService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  // A deleted account finds nothing here, so its token stops working.
  validate({ sub }: JwtClaims) {
    return sub ? this.accountsService.findById(sub) : null;
  }
}
