import { Body, Controller, Get, HttpCode, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ServiceGuard } from '../auth/service.guard';
import { ChatGateway } from './chat.gateway';
import { ChatService, toConversation } from './chat.service';
import { OpenConversationDto } from './dto/open-conversation.dto';
import { SendMessageDto } from './dto/send-message.dto';

@Controller('conversations')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly gateway: ChatGateway,
  ) {}

  // GET /conversations?offerId=...&listingId=...  (both optional)
  @Get()
  mine(@Req() req: AuthedRequest, @Query('offerId') offerId?: string, @Query('listingId') listingId?: string) {
    return this.chatService.mine(req.user!.sub, offerId, listingId);
  }

  // Backend to backend: the Offers service opens the conversation when an offer is accepted.
  @Post('internal')
  @HttpCode(200)
  @UseGuards(ServiceGuard)
  open(@Body() dto: OpenConversationDto) {
    return this.chatService.open(dto);
  }

  @Get(':id')
  async one(@Param('id') id: string, @Req() req: AuthedRequest) {
    return toConversation(await this.chatService.forMember(id, req.user!.sub));
  }

  @Get(':id/messages')
  messages(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.chatService.history(id, req.user!.sub);
  }

  @Post(':id/messages')
  async send(@Param('id') id: string, @Req() req: AuthedRequest, @Body() dto: SendMessageDto) {
    const { message, members } = await this.chatService.send(id, req.user!.sub, dto.text);
    this.gateway.broadcast(message, members);
    return message;
  }
}
