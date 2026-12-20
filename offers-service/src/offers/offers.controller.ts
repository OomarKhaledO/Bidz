import { Body, Controller, Get, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DealCompletedDto } from './dto/deal-completed.dto';
import { PlaceOfferDto } from './dto/place-offer.dto';
import { OffersService } from './offers.service';
import { WebhookSignatureGuard } from './webhook-signature.guard';

@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  // Webhook from the Deal service. No JWT: it is protected by the HMAC signature instead.
  @Post('webhooks/deal-completed')
  @HttpCode(200)
  @UseGuards(WebhookSignatureGuard)
  dealCompleted(@Body() dto: DealCompletedDto) {
    return this.offersService.markCompleted(dto.offerId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  place(@Req() req: AuthedRequest, @Body() dto: PlaceOfferDto) {
    return this.offersService.place(req.user!.sub, dto);
  }

  @Get('sent')
  @UseGuards(JwtAuthGuard)
  sent(@Req() req: AuthedRequest) {
    return this.offersService.sent(req.user!.sub);
  }

  @Get('received')
  @UseGuards(JwtAuthGuard)
  received(@Req() req: AuthedRequest) {
    return this.offersService.received(req.user!.sub);
  }

  // Used by the Administration service for statistics.
  @Get('all')
  @UseGuards(JwtAuthGuard, AdminGuard)
  all() {
    return this.offersService.all();
  }

  @Post(':id/accept')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  accept(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.offersService.accept(id, req.user!.sub);
  }

  @Post(':id/reject')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  reject(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.offersService.reject(id, req.user!.sub);
  }

  @Post(':id/withdraw')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  withdraw(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.offersService.withdraw(id, req.user!.sub);
  }
}
