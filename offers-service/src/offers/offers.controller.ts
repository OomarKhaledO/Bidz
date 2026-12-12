import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { SignedInUser } from '../jwt-auth.provider';
import {
  pageSchema,
  placeOfferSchema,
  receivedOffersSchema,
} from './offers.dto';
import type {
  PageQuery,
  PlaceOfferDto,
  ReceivedOffersQuery,
} from './offers.dto';
import { OffersService } from './offers.service';

@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Post()
  place(
    @CurrentUser() user: SignedInUser,
    @Body({ schema: placeOfferSchema }) body: PlaceOfferDto,
  ) {
    return this.offersService.place(user.id, body);
  }

  // 'sent' and 'received' are declared before ':id', which would match them.
  @Get('sent')
  viewSent(
    @CurrentUser() user: SignedInUser,
    @Query({ schema: pageSchema }) query: PageQuery,
  ) {
    return this.offersService.findSent(user.id, query);
  }

  @Get('received')
  viewReceived(
    @CurrentUser() user: SignedInUser,
    @Query({ schema: receivedOffersSchema }) query: ReceivedOffersQuery,
  ) {
    return this.offersService.findReceived(user.id, query);
  }

  @Get(':id')
  view(
    @CurrentUser() user: SignedInUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.offersService.findOne(id, user.id);
  }

  @Post(':id/withdraw')
  @HttpCode(200)
  withdraw(
    @CurrentUser() user: SignedInUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.offersService.withdraw(id, user.id);
  }

  @Post(':id/accept')
  @HttpCode(200)
  accept(
    @CurrentUser() user: SignedInUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.offersService.accept(id, user.id);
  }

  @Post(':id/reject')
  @HttpCode(200)
  reject(
    @CurrentUser() user: SignedInUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.offersService.reject(id, user.id);
  }
}
