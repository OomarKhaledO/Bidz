import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ServiceClient } from './service-client';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { hashPassword, verifyPassword } from './password';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly services: ServiceClient,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    if (await this.usersService.findByEmail(email)) {
      throw new ConflictException('An account with this email already exists.');
    }

    const user = await this.usersService.create({
      name: dto.name,
      email,
      location: dto.location,
      passwordHash: hashPassword(dto.password),
    });

    const token = await this.sign(user.id, user.role);
    await this.grantWelcomeCredits(user.id);
    return { accessToken: token };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email.toLowerCase());
    if (!user || !verifyPassword(dto.password, user.passwordHash)) {
      throw new UnauthorizedException('Wrong email or password.');
    }
    if (user.status === 'suspended') {
      throw new ForbiddenException('This account is suspended.');
    }
    return { accessToken: await this.sign(user.id, user.role) };
  }

  private sign(id: string, role: string) {
    return this.jwtService.signAsync({ sub: id, role });
  }

  // Asks the Balance service for the 10 welcome credits. A missing or failing
  // Balance service must not stop someone from signing up.
  private async grantWelcomeCredits(userId: string) {
    const url = this.config.get<string>('BALANCE_SERVICE_URL');
    if (!url) return;
    try {
      const result = await this.services.call('Balance', url, '/balance/internal/grant', 'POST', {
        userId,
        amount: 10,
        label: 'Welcome member allocation',
      });
      if (result.status >= 400) this.logger.warn('Balance service refused the welcome credits.');
    } catch (error) {
      this.logger.warn('Balance service not reachable, welcome credits not granted.');
    }
  }
}
