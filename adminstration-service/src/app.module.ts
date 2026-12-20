import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminUsersModule } from './admin-users/admin-users.module';
import { AdminListingsModule } from './admin-listings/admin-listings.module';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { ResponseTimeInterceptor } from './common/response-time.interceptor';
import { ReportsModule } from './reports/reports.module';
import { PublicStatsModule } from './public-stats/public-stats.module';
import { StatsModule } from './stats/stats.module';
import { TrafficModule } from './traffic/traffic.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        // Own database for this service, even if the connection string names another one.
        return { uri: config.get<string>('MONGODB_URI'), dbName: 'bidz-admin' };
      },
    }),
    AuthModule,
    ReportsModule,
    AdminListingsModule,
    AdminUsersModule,
    StatsModule,
    TrafficModule,
    PublicStatsModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_INTERCEPTOR, useClass: ResponseTimeInterceptor }],
})
export class AppModule {}
