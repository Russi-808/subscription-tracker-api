import { Controller, Get, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { NotificationsService } from './notifications.service';
import { TelegramService } from './telegram.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly telegramService: TelegramService,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Get('telegram-link')
  @ApiOperation({
    summary: 'Generate a one-click deep link to connect Telegram',
  })
  async getTelegramLink(@Request() req: { user: { userId: number } }) {
    return this.telegramService.generateConnectLink(req.user.userId);
  }

  @Post('trigger-check')
  @ApiOperation({ summary: 'Manually trigger renewal check (for testing)' })
  async triggerCheck() {
    await this.notificationsService.handleCron();
    return { message: 'Renewal check triggered and queued' };
  }
}
