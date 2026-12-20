import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module';
import { AdminGuard } from './admin.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ServiceClient } from './service-client';
import { ServiceGuard } from './service.guard';

// Global so the guards can be used in any module. The secret comes from .env.
@Global()
@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return { secret: config.get<string>('JWT_SECRET'), signOptions: { expiresIn: '7d' } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, AdminGuard, ServiceGuard, ServiceClient],
  exports: [JwtModule, JwtAuthGuard, AdminGuard, ServiceGuard, ServiceClient],
})
export class AuthModule {}
