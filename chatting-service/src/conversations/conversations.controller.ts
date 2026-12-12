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
  sendMessageSchema,
  startConversationSchema,
} from './conversations.dto';
import type {
  PageQuery,
  SendMessageDto,
  StartConversationDto,
} from './conversations.dto';
import { ConversationsService } from './conversations.service';

@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  @HttpCode(200)
  start(
    @CurrentUser() user: SignedInUser,
    @Body({ schema: startConversationSchema }) body: StartConversationDto,
  ) {
    return this.conversationsService.start(user.id, body);
  }

  @Get()
  viewMine(
    @CurrentUser() user: SignedInUser,
    @Query({ schema: pageSchema }) query: PageQuery,
  ) {
    return this.conversationsService.findMine(user.id, query);
  }

  @Get(':id/messages')
  viewMessages(
    @CurrentUser() user: SignedInUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query({ schema: pageSchema }) query: PageQuery,
  ) {
    return this.conversationsService.findMessages(id, user.id, query);
  }

  @Post(':id/messages')
  send(
    @CurrentUser() user: SignedInUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: sendMessageSchema }) body: SendMessageDto,
  ) {
    return this.conversationsService.send(id, user.id, body);
  }
}
