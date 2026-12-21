import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import Stripe from 'stripe';
import { db } from '../prisma/db';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private stripe: Stripe;
  constructor(
    @InjectQueue('notifications')
    private readonly notificationsQueue: Queue,
  ) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY is not set in environment variables');
    }
    this.stripe = new Stripe(secretKey || 'sk_test_placeholder');
  }
  async createCheckoutSession(userId: number): Promise<{ url: string }> {
    const user = await db.orm.public.User.where({ id: userId }).first();

    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.plan === 'PRO') {
      throw new BadRequestException('User already has an active PRO plan');
    }
    const priceId = process.env.STRIPE_PRO_PRICE_ID;
    if (!priceId) {
      throw new BadRequestException('STRIPE_PRO_PRICE_ID is not configured');
    }
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: user.email,
      client_reference_id: user.id.toString(),
      metadata: {
        userId: user.id.toString(),
      },
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${frontendUrl}/?payment=success`,
      cancel_url: `${frontendUrl}/?payment=cancel`,
    });
    if (!session.url) {
      throw new BadRequestException('Failed to create Stripe checkout URL');
    }

    return { url: session.url };
  }
  async handleWebhook(signature: string, rawBody: Buffer) {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new BadRequestException('STRIPE_WEBHOOK_SECRET is not configured');
    }
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Webhook signature verification failed: ${message}`);
      throw new BadRequestException(`Webhook Error: ${message}`);
    }
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      await this.processCheckoutCompleted(event.id, session);
    }
    return { received: true };
  }
  private async processCheckoutCompleted(
    stripeEventId: string,
    session: Stripe.Checkout.Session,
  ) {
    const existingEvent = await db.orm.public.PaymentEvent.where({
      stripeEventId,
    }).first();
    if (existingEvent) {
      this.logger.log(
        `Duplicate webhook ignored: event ${stripeEventId} already processed.`,
      );
      return;
    }
    const userIdRaw = session.metadata?.userId || session.client_reference_id;
    const userId = userIdRaw ? Number(userIdRaw) : NaN;
    if (!userId || Number.isNaN(userId)) {
      this.logger.error(
        `Missing or invalid userId in Stripe session ${session.id}`,
      );
      return;
    }
    await db.orm.public.PaymentEvent.create({
      stripeEventId,
      stripeSessionId: session.id,
      userId,
      amountTotal: session.amount_total ?? null,
      currency: session.currency ?? null,
      status: session.payment_status,
    });
    await db.orm.public.User.where({ id: userId }).update({
      plan: 'PRO',
    });
    this.logger.log(`User #${userId} successfully upgraded to PRO plan.`);
    const user = await db.orm.public.User.where({ id: userId }).first();
    if (user?.telegramChatId) {
      await this.notificationsQueue.add(
        'pro-activated',
        {
          userId: user.id,
          telegramChatId: user.telegramChatId,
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
