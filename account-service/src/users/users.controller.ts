import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { requireRole } from './jwt-auth.provider';
import type { Caller } from './jwt-auth.provider';
import { toPublicUser, toUser } from './user.schema';
import {
  idsSchema,
  ratingSchema,
  statusSchema,
  updateMeSchema,
} from './users.dto';
import type { RatingDto, StatusDto, UpdateMeDto } from './users.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Public, because visitors who aren't signed in see sellers' names too.
  @Public()
  @Get()
  async lookUp(@Query('ids', { schema: idsSchema }) ids: string[]) {
    return (await this.usersService.findByIds(ids)).map(toPublicUser);
  }

  @Get('me')
  async viewMe(@CurrentUser() caller: Caller) {
    return toUser(await this.usersService.getById(caller.id));
  }

  @Patch('me')
  async updateMe(
    @CurrentUser() caller: Caller,
    @Body({ schema: updateMeSchema }) body: UpdateMeDto,
  ) {
    return toUser(await this.usersService.update(caller.id, body));
  }

  /** For the Administration service. */
  @Get('all')
  async viewAll(@CurrentUser() caller: Caller) {
    requireRole(caller, 'admin');
    return (await this.usersService.findAll()).map(toUser);
  }

  /** For the Administration service. */
  @Patch(':id/status')
  async setStatus(
    @CurrentUser() caller: Caller,
    @Param('id') id: string,
    @Body({ schema: statusSchema }) body: StatusDto,
  ) {
    requireRole(caller, 'admin');
    return toUser(await this.usersService.update(id, body));
  }

  /** For the Deal service, after it saves a review. */
  @Patch(':id/rating')
  async setRating(
    @CurrentUser() caller: Caller,
    @Param('id') id: string,
    @Body({ schema: ratingSchema }) body: RatingDto,
  ) {
    requireRole(caller, 'service');
    return toPublicUser(await this.usersService.update(id, body));
  }
}
