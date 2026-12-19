import { Controller, Get, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminUsersService } from './admin-users.service';

// Every route here is for admins only.
@Controller('admin/users')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  // GET /admin/users
  @Get()
  async getAllUsers(@Req() request: AuthedRequest) {
    return this.adminUsersService.getAllUsers(String(request.token));
  }

  // POST /admin/users/:id/suspend
  @Post(':id/suspend')
  @HttpCode(200)
  async suspendUser(@Param('id') id: string, @Req() request: AuthedRequest) {
    return this.adminUsersService.suspendUser(id, String(request.token));
  }

  // POST /admin/users/:id/reinstate
  @Post(':id/reinstate')
  @HttpCode(200)
  async reinstateUser(@Param('id') id: string, @Req() request: AuthedRequest) {
    return this.adminUsersService.reinstateUser(id, String(request.token));
  }
}
