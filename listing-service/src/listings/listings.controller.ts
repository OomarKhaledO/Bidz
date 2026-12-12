import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import type { SignedInUser } from '../jwt-auth.provider';
import {
  createListingSchema,
  pageSchema,
  updateListingSchema,
} from './listings.dto';
import type {
  CreateListingDto,
  PageQuery,
  UpdateListingDto,
} from './listings.dto';
import { ListingsService } from './listings.service';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Post()
  create(
    @CurrentUser() user: SignedInUser,
    @Body({ schema: createListingSchema }) body: CreateListingDto,
  ) {
    return this.listingsService.create(user.id, body);
  }

  @Public()
  @Get()
  viewAll(@Query({ schema: pageSchema }) query: PageQuery) {
    return this.listingsService.findActive(query);
  }

  // Declared before ':id', which would otherwise match "mine".
  @Get('mine')
  viewMine(
    @CurrentUser() user: SignedInUser,
    @Query({ schema: pageSchema }) query: PageQuery,
  ) {
    return this.listingsService.findBySeller(user.id, query);
  }

  @Public()
  @Get(':id')
  viewDetails(@Param('id', ParseUUIDPipe) id: string) {
    return this.listingsService.findOne(id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: SignedInUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateListingSchema }) body: UpdateListingDto,
  ) {
    return this.listingsService.update(id, user.id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: SignedInUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listingsService.remove(id, user.id);
  }
}
