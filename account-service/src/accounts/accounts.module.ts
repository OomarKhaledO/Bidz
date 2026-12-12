import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from './account.entity';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { AuthController } from './auth.controller';
import { JwtAuth } from './jwt-auth.provider';

@Module({
  imports: [TypeOrmModule.forFeature([Account])],
  controllers: [AuthController, AccountsController],
  providers: [AccountsService, JwtAuth],
})
export class AccountsModule {}
