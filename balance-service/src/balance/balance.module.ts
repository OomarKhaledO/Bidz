import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LedgerEntry, LedgerEntrySchema, Wallet, WalletSchema } from './balance.schema';
import { BalanceController } from './balance.controller';
import { BalanceService } from './balance.service';

@Module({
  imports: [MongooseModule.forFeature([
    { name: Wallet.name, schema: WalletSchema },
    { name: LedgerEntry.name, schema: LedgerEntrySchema },
  ])],
  controllers: [BalanceController],
  providers: [BalanceService],
})
export class BalanceModule {}
