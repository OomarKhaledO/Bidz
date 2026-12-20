import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { Throttle, minutes } from '@nestjs/throttler';
import { BalanceClient } from './balance-client';
import type { UserDocument } from './user.schema';
import { loginSchema, registerSchema } from './users.dto';
import type { LoginDto, RegisterDto } from './users.dto';
import { UsersService } from './users.service';

@Public()
@Throttle({ default: { limit: 10, ttl: minutes(1) } })
@Controller('auth')
export class AuthController {
  constructor(
    private readonly usersService: UsersService,
    private readonly balanceClient: BalanceClient,
    private readonly tokenService: TokenService,
  ) {}

  @Post('register')
  async register(@Body({ schema: registerSchema }) body: RegisterDto) {
    const user = await this.usersService.register(body);
    await this.balanceClient.grantWelcomeCredits(user.id);
    return this.issueToken(user);
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: loginSchema }) body: LoginDto) {
    return this.issueToken(await this.usersService.checkLogin(body));
  }

  private async issueToken(user: UserDocument) {
    const { accessToken } = await this.tokenService.issue(user.id, {
      method: 'password',
      // The Listing service shows the name next to a member's question.
      claims: { role: user.role, name: user.name },
    });
    return { accessToken };
  }
}
