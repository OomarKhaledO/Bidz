import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ServiceGuard } from '../auth/service.guard';
import { SetRatingDto } from './dto/set-rating.dto';
import { SetStatusDto } from './dto/set-status.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  me(@Req() req: AuthedRequest) {
    return this.usersService.me(req.user!.sub);
  }

  @Patch('me')
  updateMe(@Req() req: AuthedRequest, @Body() dto: UpdateMeDto) {
    return this.usersService.updateBio(req.user!.sub, dto.bio);
  }

  // GET /users?ids=id1,id2
  @Get()
  lookup(@Query('ids') ids = '') {
    return this.usersService.lookup(ids);
  }

  // Backend to backend: used by the Administration service.
  @Get('all')
  @UseGuards(AdminGuard)
  all() {
    return this.usersService.all();
  }

  @Patch(':id/status')
  @UseGuards(AdminGuard)
  setStatus(@Param('id') id: string, @Body() dto: SetStatusDto) {
    return this.usersService.setStatus(id, dto.status);
  }

  // Backend to backend: used by the Deal service after a review.
  @Patch(':id/rating')
  @UseGuards(ServiceGuard)
  setRating(@Param('id') id: string, @Body() dto: SetRatingDto) {
    return this.usersService.setRating(id, dto.rating, dto.reviewCount);
  }
}
