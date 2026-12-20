import { Body, Controller, HttpCode, Post, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ServiceGuard } from '../auth/service.guard';
import { IngestTrafficDto } from './dto/ingest-traffic.dto';
import { TrafficService } from './traffic.service';

// The API gateway sees every request of the whole system. It sends the critical ones here,
// so the admin's live traffic shows more than the Administration service's own requests.
@Controller('admin/traffic')
@UseGuards(JwtAuthGuard, ServiceGuard)
export class TrafficIngestController {
  constructor(private readonly trafficService: TrafficService) {}

  @Post('ingest')
  @HttpCode(204)
  @UsePipes(new ValidationPipe({ whitelist: true }))
  ingest(@Body() dto: IngestTrafficDto): void {
    this.trafficService.record(dto.method, dto.path, dto.status, dto.milliseconds, dto.user ?? null, dto.service, dto.reason);
  }
}
