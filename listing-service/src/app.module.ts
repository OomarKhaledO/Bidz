import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_PIPE } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuth } from './jwt-auth.provider';
import { ListingsModule } from './listings/listings.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'better-sqlite3' as const,
        database: process.env.DATABASE_PATH ?? 'listing.sqlite',
        autoLoadEntities: true,
        // Creates tables from the entities. Switch to migrations before a real deployment.
        synchronize: process.env.NODE_ENV !== 'production',
      }),
    }),
    AuthenticationModule.forRoot(),
    ListingsModule,
  ],
  providers: [
    JwtAuth,
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
  ],
})
export class AppModule {}
