import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { Throttle, minutes } from '@nestjs/throttler';
import { signInSchema, signUpSchema } from './accounts.dto';
import type { SignInDto, SignUpDto } from './accounts.dto';
import { AccountsService } from './accounts.service';

@Public()
@Throttle({ default: { limit: 10, ttl: minutes(1) } })
@Controller('auth')
export class AuthController {
  constructor(
    private readonly accountsService: AccountsService,
    private readonly tokenService: TokenService,
  ) {}

  @Post('sign-up')
  signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
    return this.accountsService.signUp(body);
  }

  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body({ schema: signInSchema }) body: SignInDto) {
    const { id } = await this.accountsService.checkSignIn(body);
    return this.tokenService.issue(id, { method: 'password' });
  }
}
