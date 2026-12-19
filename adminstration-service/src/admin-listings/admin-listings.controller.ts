import { Controller, Get, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminListingsService } from './admin-listings.service';

// Every route here is for admins only.
@Controller('admin/listings')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminListingsController {
  constructor(private readonly adminListingsService: AdminListingsService) {}

  // GET /admin/listings
  @Get()
  async getAllListings(@Req() request: AuthedRequest) {
    return this.adminListingsService.getAllListings(String(request.token));
  }

  // POST /admin/listings/:id/remove
  @Post(':id/remove')
  @HttpCode(200)
  async removeListing(@Param('id') id: string, @Req() request: AuthedRequest) {
    return this.adminListingsService.removeListing(id, String(request.token));
  }

  // POST /admin/listings/:id/restore
  @Post(':id/restore')
  @HttpCode(200)
  async restoreListing(@Param('id') id: string, @Req() request: AuthedRequest) {
    return this.adminListingsService.restoreListing(id, String(request.token));
  }
}
