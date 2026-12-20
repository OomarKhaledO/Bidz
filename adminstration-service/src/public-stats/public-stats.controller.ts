import { Controller, Get } from '@nestjs/common';
import { PublicStatsService } from './public-stats.service';
import { PublicStats } from './public-stats.types';

// No guard on purpose: anybody may read these totals.
@Controller('public/stats')
export class PublicStatsController {
  constructor(private readonly publicStatsService: PublicStatsService) {}

  // GET /public/stats
  @Get()
  async getPublicStats(): Promise<PublicStats> {
    return this.publicStatsService.getPublicStats();
  }
}
