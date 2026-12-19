import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { StatsService } from './stats.service';

@Controller('admin/stats')
@UseGuards(JwtAuthGuard, AdminGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  // GET /admin/stats  (admin only)
  @Get()
  async getStats(@Req() request: AuthedRequest) {
    return this.statsService.getStats(String(request.token));
  }
}
