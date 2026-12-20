import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from './admin.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ServiceGuard } from './service.guard';

// Gives the other modules the JWT check. The secret comes from .env.
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return { secret: config.get<string>('JWT_SECRET') };
      },
    }),
  ],
  providers: [JwtAuthGuard, AdminGuard, ServiceGuard],
  exports: [JwtModule, JwtAuthGuard, AdminGuard, ServiceGuard],
})
export class AuthModule {}
