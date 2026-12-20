import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { AuthedRequest } from './auth.types';

// For calls from other parts of the system (the API gateway). Only a service token (or an admin) may pass.
// Always use it after JwtAuthGuard.
@Injectable()
export class ServiceGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const role = request.user?.role;
    if (role !== 'service' && role !== 'admin') {
      throw new ForbiddenException('Only other services can do this.');
    }
    return true;
  }
}
