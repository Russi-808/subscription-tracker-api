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

export interface ProActivatedJobData {
  userId: number;
  telegramChatId: string;
}

type NotificationJobData = RenewalReminderJobData | ProActivatedJobData;

@Processor('notifications')
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);
  constructor(private readonly telegramService: TelegramService) {
    super();
  }
  async process(job: Job<NotificationJobData>): Promise<void> {
    if (job.name === 'pro-activated') {
      const { telegramChatId, userId } = job.data as ProActivatedJobData;
      this.logger.log(`Sending PRO activation notice to user #${userId}`);

      await this.telegramService.sendMessage(
        telegramChatId,
        '🎉 <b>Your PRO Plan is now active!</b>\n\nYou can now track unlimited subscriptions.',
      );
      return;
    }
    if (job.name === 'send-renewal-reminder') {
      const {
        userId,
        telegramChatId,
        subscriptionName,
        price,
        currency,
        billingDate,
      } = job.data as RenewalReminderJobData;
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
    this.logger.warn(`Unknown job name received: ${job.name} (id=${job.id})`);
  }
}
