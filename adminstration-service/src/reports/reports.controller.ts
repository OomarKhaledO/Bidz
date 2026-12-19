import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ReportsService } from './reports.service';

@Controller()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  // POST /reports  { listingId, reason }  (any signed-in member)
  @Post('reports')
  @UseGuards(JwtAuthGuard)
  async createReport(@Body() body: any, @Req() request: AuthedRequest) {
    // Check the body by hand, so the messages are easy to read.
    if (!body || typeof body.listingId !== 'string' || body.listingId.trim() === '') {
      throw new BadRequestException('listingId is required.');
    }
    if (typeof body.reason !== 'string' || body.reason.trim() === '') {
      throw new BadRequestException('Write a reason for the report.');
    }

    const reporterId = String(request.user?.sub);
    const token = String(request.token);
    return this.reportsService.createReport(
      body.listingId.trim(),
      body.reason.trim(),
      reporterId,
      token,
    );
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
  async dismissReport(@Param('id') id: string) {
    return this.reportsService.dismissReport(id);
  }
}
