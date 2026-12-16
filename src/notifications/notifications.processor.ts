import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { TelegramService } from './telegram.service';

export interface RenewalReminderJobData {
  userId: number;
  telegramChatId: string;
  subscriptionName: string;
  price: string;
  currency: string;
  billingDate: string;
}
@Processor('notifications')
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);
  constructor(private readonly telegramService: TelegramService) {
    super();
  }
  async process(job: Job<RenewalReminderJobData>): Promise<void> {
    if (job.name !== 'send-renewal-reminder') {
      return;
    }
    const {
      userId,
      telegramChatId,
      subscriptionName,
      price,
      currency,
      billingDate,
    } = job.data;
    const formattedDate = new Date(billingDate).toISOString().split('T')[0];
    const message = [
      `<b>Subscription Renewal Reminder</b>`,
      ``,
      `Your subscription <b> ${subscriptionName}</b> will be billed tomorrow (<b>${formattedDate}</b>).`,
      `Amount: <b>${price} ${currency}</b>`,
    ].join('\n');
    this.logger.log(
      `Processing job ${job.id}: sending Telegram reminder to userId=${userId}`,
    );
    await this.telegramService.sendMessage(telegramChatId, message);
  }
}
