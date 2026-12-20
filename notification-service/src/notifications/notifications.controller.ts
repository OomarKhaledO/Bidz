import { Body, Controller, Get, HttpCode, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { AuthedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ServiceGuard } from '../auth/service.guard';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.notificationsService.list(req.user!.sub);
  }

  @Get('unread-count')
  async unreadCount(@Req() req: AuthedRequest) {
    return { count: await this.notificationsService.unreadCount(req.user!.sub) };
  }

  // Long polling: GET /notifications/unread-count/wait?known=2
  // Answers as soon as the unread number is no longer 2, or after 25 seconds with the same number.
  @Get('unread-count/wait')
  wait(@Req() req: AuthedRequest, @Query('known') known = '0') {
    return this.notificationsService.waitForChange(req.user!.sub, Number(known) || 0);
  }

  // Backend to backend: other services create a notification for a member.
  @Post()
  @UseGuards(ServiceGuard)
  create(@Body() dto: CreateNotificationDto) {
    return this.notificationsService.create(dto);
  }

  // "read-all" is declared before ":id/read" so it is never read as an id.
  @Post('read-all')
  @HttpCode(204)
  markAllRead(@Req() req: AuthedRequest) {
    return this.notificationsService.markAllRead(req.user!.sub);
  }

  @Post(':id/read')
  @HttpCode(204)
  markRead(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.notificationsService.markRead(req.user!.sub, id);
  }
}
