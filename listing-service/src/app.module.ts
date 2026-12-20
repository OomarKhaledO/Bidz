import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { MongooseModule } from '@nestjs/mongoose';
import { validateEnv } from './env';
import { ListingsModule } from './listings/listings.module';
import { SignInMessageFilter } from './sign-in-message.filter';
import { validationPipe } from './validation.pipe';

@Module({
  imports: [
    ConfigModule.forRoot({ validate: validateEnv }),
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: process.env.MONGODB_URI,
        waitForModelInit: true,
      }),
    }),
    AuthenticationModule.forRoot(),
    ListingsModule,
  ],
  providers: [
    { provide: APP_PIPE, useValue: validationPipe },
    { provide: APP_FILTER, useClass: SignInMessageFilter },
  ],
})
export class AppModule {}
