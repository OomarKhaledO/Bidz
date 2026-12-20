import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateReportDto } from './dto/create-report.dto';
import { ParseReportIdPipe } from './pipes/parse-report-id.pipe';
import { ReportsService } from './reports.service';

// Checks the body against the DTO. Only the fields written in the DTO are kept.
const bodyPipe = new ValidationPipe({
  whitelist: true,
  transform: true,
  stopAtFirstError: true,
});

@Controller()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  // POST /reports  { listingId, reason }  (any signed-in member)
  @Post('reports')
  @UseGuards(JwtAuthGuard)
  async createReport(@Body(bodyPipe) body: CreateReportDto, @Req() request: AuthedRequest) {
    const reporterId = String(request.user?.sub);
    const token = String(request.token);
    return this.reportsService.createReport(body.listingId, body.reason, reporterId, token);
  }

  // GET /admin/reports  (admin only)
  @Get('admin/reports')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getOpenReports() {
    return this.reportsService.getOpenReports();
  }

  // POST /admin/reports/:id/dismiss  (admin only)
  @Post('admin/reports/:id/dismiss')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, AdminGuard)
  async dismissReport(@Param('id', ParseReportIdPipe) id: string) {
    return this.reportsService.dismissReport(id);
  }
}
