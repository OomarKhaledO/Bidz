import { Controller, Get, MessageEvent, Sse, UseGuards } from '@nestjs/common';
import { Observable } from 'rxjs';
import { AdminGuard } from '../auth/admin.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TrafficService } from './traffic.service';
import { TrafficEvent } from './traffic.types';

// Every route here is for admins only.
@Controller('admin/traffic')
@UseGuards(JwtAuthGuard, AdminGuard)
export class TrafficController {
  constructor(private readonly trafficService: TrafficService) {}

  // GET /admin/traffic : the last requests (a normal answer, no stream)
  @Get()
  getRecent(): TrafficEvent[] {
    return this.trafficService.getRecent();
  }

  // GET /admin/traffic/stream : SSE. The connection stays open and each request is pushed.
  @Sse('stream')
  stream(): Observable<MessageEvent> {
    return this.trafficService.getStream();
  }
}
