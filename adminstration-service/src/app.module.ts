import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminUsersModule } from './admin-users/admin-users.module';
import { AdminListingsModule } from './admin-listings/admin-listings.module';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { ReportsModule } from './reports/reports.module';
import { StatsModule } from './stats/stats.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return { uri: config.get<string>('MONGODB_URI') };
      },
    }),
    AuthModule,
    ReportsModule,
    AdminListingsModule,
    AdminUsersModule,
    StatsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
