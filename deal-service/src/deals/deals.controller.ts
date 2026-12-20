import { Body, Controller, Get, HttpCode, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ServiceGuard } from '../auth/service.guard';
import { CreateDealDto } from './dto/create-deal.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { DealsService } from './deals.service';

@Controller('deals')
@UseGuards(JwtAuthGuard)
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

  @Get()
  mine(@Req() req: AuthedRequest) {
    return this.dealsService.mine(req.user!.sub);
  }

  // "all" is declared before ":id" routes so it is never read as an id.
  @Get('all')
  @UseGuards(AdminGuard)
  all() {
    return this.dealsService.all();
  }

  // Backend to backend: the Offers service creates the deal when an offer is accepted.
  @Post('internal')
  @HttpCode(200)
  @UseGuards(ServiceGuard)
  create(@Body() dto: CreateDealDto) {
    return this.dealsService.create(dto);
  }

  @Post(':id/confirm')
  @HttpCode(200)
  confirm(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.dealsService.confirm(id, req.user!.sub);
  }

  @Post(':id/reviews')
  @HttpCode(200)
  review(@Param('id') id: string, @Req() req: AuthedRequest, @Body() dto: CreateReviewDto) {
    return this.dealsService.review(id, req.user!.sub, dto);
  }
}

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class ReviewsController {
  constructor(private readonly dealsService: DealsService) {}

  @Get()
  list(@Query('revieweeId') revieweeId = '') {
    return this.dealsService.reviewsFor(revieweeId);
  }
}
