import { Controller, Get, Query } from '@nestjs/common';
import { ListingsService } from './listings.service';

// No sign-in needed: the Next.js server pages (ISR and SSR) call this, and they have no browser token.
@Controller('listings/public')
export class PublicListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Get('active')
  active(@Query('sellerId') sellerId?: string) {
    return this.listingsService.publicActive(sellerId);
  }
}
