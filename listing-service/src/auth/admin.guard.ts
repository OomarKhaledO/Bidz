import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuthedRequest } from './auth.types';

// Lets only an admin through. Always use it after JwtAuthGuard.
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthedRequest>();

    if (!request.user || request.user.role !== 'admin') {
      throw new ForbiddenException('Admins only.');
    }

    return true;
  }
}
