import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { db } from '../prisma/db';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async handleCron() {
    const startOfTomorrow = new Date();
    startOfTomorrow.setUTCDate(startOfTomorrow.getUTCDate() + 1);
    startOfTomorrow.setUTCHours(0, 0, 0, 0);
    const endOfTommorow = new Date(startOfTomorrow);
    endOfTommorow.setUTCDate(endOfTommorow.getUTCDate() + 1);
    const subscriptions = await db.orm.public.Subscription.where({
      isActive: true,
    }).all();
    for (const sub of subscriptions) {
      const billingDate = new Date(sub.nextBillingDate);
      if (
        billingDate >= startOfTomorrow &&
        billingDate < endOfTommorow &&
        sub.userId
      ) {
        const user = await db.orm.public.User.where({ id: sub.userId }).first();
        if (user) {
          this.logger.log(
            `[Reminder] User ${user.email}: "${sub.name}" (${sub.price} ${sub.currency}) will be billed tomorrow!`,
          );
        }
      }
    }
  }
}
