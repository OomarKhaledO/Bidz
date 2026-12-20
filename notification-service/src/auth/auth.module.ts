import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from './admin.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ServiceClient } from './service-client';
import { ServiceGuard } from './service.guard';

// Global so the guards and the service client work in any module. The secret is shared by all services.
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ secret: config.get<string>('JWT_SECRET') }),
    }),
  ],
  providers: [JwtAuthGuard, AdminGuard, ServiceGuard, ServiceClient],
  exports: [JwtModule, JwtAuthGuard, AdminGuard, ServiceGuard, ServiceClient],
})
export class AuthModule {}
