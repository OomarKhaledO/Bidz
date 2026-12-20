import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { requireRole, Visitor, VisitorGuard } from '../jwt-auth.provider';
import type { Caller } from '../jwt-auth.provider';
import { toListing } from './listing.schema';
import {
  answerSchema,
  browseSchema,
  createListingSchema,
  questionSchema,
  updateListingSchema,
} from './listings.dto';
import type {
  AnswerDto,
  BrowseQuery,
  CreateListingDto,
  QuestionDto,
  UpdateListingDto,
} from './listings.dto';
import { ListingsService } from './listings.service';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Public()
  @Get()
  async browse(@Query({ schema: browseSchema }) query: BrowseQuery) {
    const items = (await this.listingsService.browse(query)).map(toListing);
    return { items, total: items.length };
  }

  // 'mine' and 'all' are declared before ':id', which would match them.
  @Get('mine')
  async viewMine(@CurrentUser() caller: Caller) {
    return (await this.listingsService.findMine(caller.id)).map(toListing);
  }

  /** For the Administration service. */
  @Get('all')
  async viewAll(@CurrentUser() caller: Caller) {
    requireRole(caller, 'admin');
    return (await this.listingsService.findAll()).map(toListing);
  }

  @Public()
  @UseGuards(VisitorGuard)
  @Get(':id')
  async viewDetails(
    @Param('id') id: string,
    @Visitor() visitor: Caller | null,
  ) {
    return toListing(await this.listingsService.findOne(id, visitor));
  }

  @Post()
  async create(
    @CurrentUser() caller: Caller,
    @Body({ schema: createListingSchema }) body: CreateListingDto,
  ) {
    return toListing(await this.listingsService.create(caller.id, body));
  }

  /** The seller edits their listing, or an admin changes only its status. */
  @Patch(':id')
  async update(
    @CurrentUser() caller: Caller,
    @Param('id') id: string,
    @Body({ schema: updateListingSchema }) body: UpdateListingDto,
  ) {
    return toListing(await this.listingsService.update(id, caller, body));
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() caller: Caller, @Param('id') id: string) {
    return this.listingsService.remove(id, caller);
  }

  @Post(':id/questions')
  async ask(
    @CurrentUser() caller: Caller,
    @Param('id') id: string,
    @Body({ schema: questionSchema }) { question }: QuestionDto,
  ) {
    return toListing(await this.listingsService.ask(id, caller, question));
  }

  @Patch(':id/questions/:questionId')
  async answer(
    @CurrentUser() caller: Caller,
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @Body({ schema: answerSchema }) { answer }: AnswerDto,
  ) {
    return toListing(
      await this.listingsService.answer(id, questionId, caller, answer),
    );
  }

  /** For the Offers service, each time an offer is placed. */
  @Post(':id/offer-count')
  async countOffer(@CurrentUser() caller: Caller, @Param('id') id: string) {
    requireRole(caller, 'service');
    return toListing(await this.listingsService.countOffer(id));
  }
}
