import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ServiceGuard } from '../auth/service.guard';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { CreateListingDto } from './dto/create-listing.dto';
import { AnswerQuestionDto, AskQuestionDto } from './dto/question.dto';
import { SearchListingsDto } from './dto/search-listings.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { ListingsService } from './listings.service';

@Controller('listings')
@UseGuards(JwtAuthGuard)
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Get()
  search(@Query() filters: SearchListingsDto) {
    return this.listingsService.search(filters);
  }

  // "mine" and "all" are declared before ":id" so they are not read as an id.
  @Get('mine')
  mine(@Req() req: AuthedRequest) {
    return this.listingsService.mine(req.user!.sub);
  }

  @Get('all')
  @UseGuards(AdminGuard)
  all() {
    return this.listingsService.all();
  }

  @Get(':id')
  getOne(@Param('id', ParseObjectIdPipe) id: string, @Req() req: AuthedRequest) {
    return this.listingsService.getOne(id, req.user!);
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateListingDto) {
    return this.listingsService.create(req.user!.sub, dto);
  }

  @Patch(':id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Req() req: AuthedRequest, @Body() dto: UpdateListingDto) {
    return this.listingsService.update(id, req.user!, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: AuthedRequest) {
    return this.listingsService.remove(id, req.user!);
  }

  @Post(':id/questions')
  ask(@Param('id', ParseObjectIdPipe) id: string, @Req() req: AuthedRequest, @Body() dto: AskQuestionDto) {
    return this.listingsService.ask(id, req.user!, req.token!, dto.question);
  }

  @Patch(':id/questions/:questionId')
  answer(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('questionId') questionId: string,
    @Req() req: AuthedRequest,
    @Body() dto: AnswerQuestionDto,
  ) {
    return this.listingsService.answer(id, questionId, req.user!, dto.answer);
  }

  // Backend to backend: the Deal service calls this when a deal is completed.
  @Post(':id/mark-sold')
  @HttpCode(200)
  @UseGuards(ServiceGuard)
  markSold(@Param('id', ParseObjectIdPipe) id: string) {
    return this.listingsService.markSold(id);
  }

  // Backend to backend: the Offers service calls this when an offer is placed.
  @Post(':id/offer-placed')
  @HttpCode(200)
  @UseGuards(ServiceGuard)
  offerPlaced(@Param('id', ParseObjectIdPipe) id: string) {
    return this.listingsService.offerPlaced(id);
  }
}
