import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthedRequest, TokenUser } from './auth.types';

// Checks that the request has a valid token from the Account service.
// After this guard runs, request.user holds the user id (sub) and the role.
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();

    // The header looks like: Authorization: Bearer <token>
    const header = request.headers['authorization'];
    if (typeof header !== 'string') {
      throw new UnauthorizedException('Sign in first.');
    }

    const parts = header.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new UnauthorizedException('Sign in first.');
    }
    const token = parts[1];

    try {
      const payload = await this.jwtService.verifyAsync<TokenUser>(token);
      request.user = payload;
      request.token = token;
    } catch (error) {
      throw new UnauthorizedException('Your session is not valid. Sign in again.');
    }

    return true;
  }
}
