import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ClientsModule } from '../clients/clients.module';
import { ReportsModule } from '../reports/reports.module';
import { StatsController } from './stats.controller';
import { StatsService } from './stats.service';

@Module({
  imports: [AuthModule, ClientsModule, ReportsModule],
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}
