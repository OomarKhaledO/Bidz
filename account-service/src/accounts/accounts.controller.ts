import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Put,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import type { Account } from './account.entity';
import { changePasswordSchema, updateAccountSchema } from './accounts.dto';
import type { ChangePasswordDto, UpdateAccountDto } from './accounts.dto';
import { AccountsService } from './accounts.service';

@Controller('accounts/me')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  view(@CurrentUser() account: Account) {
    return account;
  }

  @Patch()
  update(
    @CurrentUser() account: Account,
    @Body({ schema: updateAccountSchema }) body: UpdateAccountDto,
  ) {
    return this.accountsService.update(account.id, body);
  }

  @Put('password')
  @HttpCode(204)
  changePassword(
    @CurrentUser() account: Account,
    @Body({ schema: changePasswordSchema }) body: ChangePasswordDto,
  ) {
    return this.accountsService.changePassword(account.id, body);
  }

  @Delete()
  @HttpCode(204)
  remove(
    @CurrentUser() account: Account,
    @Body('password', { schema: z.string() }) password: string,
  ) {
    return this.accountsService.remove(account.id, password);
  }
}
