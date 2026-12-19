import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ClientsModule } from '../clients/clients.module';
import { ReportsModule } from '../reports/reports.module';
import { AdminListingsController } from './admin-listings.controller';
import { AdminListingsService } from './admin-listings.service';

@Module({
  imports: [AuthModule, ClientsModule, ReportsModule],
  controllers: [AdminListingsController],
  providers: [AdminListingsService],
})
export class AdminListingsModule {}
