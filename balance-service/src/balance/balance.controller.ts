import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ServiceGuard } from '../auth/service.guard';
import { BalanceService } from './balance.service';
import { InternalChangeDto } from './dto/internal-change.dto';
import { TopUpDto } from './dto/top-up.dto';

@Controller('balance')
@UseGuards(JwtAuthGuard)
export class BalanceController {
  constructor(private readonly balanceService: BalanceService) {}

  @Get('me')
  me(@Req() req: AuthedRequest) {
    return this.balanceService.get(req.user!.sub);
  }

  @Get('ledger')
  ledger(@Req() req: AuthedRequest) {
    return this.balanceService.history(req.user!.sub);
  }

  @Post('top-up')
  @HttpCode(200)
  topUp(@Req() req: AuthedRequest, @Body() dto: TopUpDto) {
    return this.balanceService.change(req.user!.sub, 'grant', dto.amount, `Added ${dto.amount} credits`);
  }

  // ---- Backend to backend. Only a service token may call these. ----

  @Post('internal/grant')
  @HttpCode(200)
  @UseGuards(ServiceGuard)
  grant(@Body() dto: InternalChangeDto) {
    return this.balanceService.change(dto.userId, 'grant', dto.amount, dto.label ?? 'Credits added');
  }

  @Post('internal/spend')
  @HttpCode(200)
  @UseGuards(ServiceGuard)
  spend(@Body() dto: InternalChangeDto) {
    return this.balanceService.change(dto.userId, 'spend', dto.amount, dto.label ?? 'Credits spent');
  }

  @Post('internal/refund')
  @HttpCode(200)
  @UseGuards(ServiceGuard)
  refund(@Body() dto: InternalChangeDto) {
    return this.balanceService.change(dto.userId, 'refund', dto.amount, dto.label ?? 'Credits returned');
  }

  @Post('internal/earn')
  @HttpCode(200)
  @UseGuards(ServiceGuard)
  earn(@Body() dto: InternalChangeDto) {
    return this.balanceService.change(dto.userId, 'earn', dto.amount, dto.label ?? 'Credits earned');
  }
}
