import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerGuard, ThrottlerModule, minutes } from '@nestjs/throttler';
import { validateEnv } from './env';
import { SignInMessageFilter } from './sign-in-message.filter';
import { UsersModule } from './users/users.module';
import { validationPipe } from './validation.pipe';

@Module({
  imports: [
    ConfigModule.forRoot({ validate: validateEnv }),
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: process.env.MONGODB_URI,
        // The unique email index must exist before the first sign-up.
        waitForModelInit: true,
      }),
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: minutes(1), limit: 300 }],
      errorMessage: 'Too many attempts. Wait a minute and try again.',
    }),
    AuthenticationModule.forRootAsync({
      useFactory: () => ({
        accessToken: {
          key: process.env.JWT_SECRET!,
          issuer: 'account-service',
          audience: 'e-market',
          ttl: '1h',
        },
        refreshToken: false as const,
      }),
    }),
    UsersModule,
  ],
  providers: [
    { provide: APP_PIPE, useValue: validationPipe },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: SignInMessageFilter },
  ],
})
export class AppModule {}
