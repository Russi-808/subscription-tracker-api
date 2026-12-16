import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Queue } from 'bullmq';
import { db } from '../prisma/db';
import { RenewalReminderJobData } from './notifications.processor';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectQueue('notifications')
    private readonly notificationsQueue: Queue<RenewalReminderJobData>,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async handleCron() {
    const startOfTomorrow = new Date();
    startOfTomorrow.setUTCDate(startOfTomorrow.getUTCDate() + 1);
    startOfTomorrow.setUTCHours(0, 0, 0, 0);

    const endOfTomorrow = new Date(startOfTomorrow);
    endOfTomorrow.setUTCDate(endOfTomorrow.getUTCDate() + 1);

    const subscriptions = await db.orm.public.Subscription.where({
      isActive: true,
    }).all();

    for (const sub of subscriptions) {
      const billingDate = new Date(sub.nextBillingDate);

      if (
        billingDate >= startOfTomorrow &&
        billingDate < endOfTomorrow &&
        sub.userId
      ) {
        const user = await db.orm.public.User.where({ id: sub.userId }).first();

        if (!user) continue;

        this.logger.log(
          `[Reminder] User ${user.email}: "${sub.name}" (${sub.price} ${sub.currency}) will be billed tomorrow.`,
        );

        if (user.telegramChatId) {
          await this.notificationsQueue.add(
            'send-renewal-reminder',
            {
              userId: user.id,
              telegramChatId: user.telegramChatId,
              subscriptionName: sub.name,
              price: sub.price.toString(),
              currency: sub.currency,
              billingDate: billingDate.toISOString(),
            },
            {
              attempts: 3,
              backoff: {
                type: 'exponential',
                delay: 2000,
              },
              removeOnComplete: true,
            },
          );
        }
      }
    }
  }
}
