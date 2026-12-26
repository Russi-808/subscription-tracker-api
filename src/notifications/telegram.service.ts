import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Bot } from 'grammy';
import * as https from 'node:https';
import { db } from '../prisma/db';

interface TelegramLinkPayLoad {
  sub: number;
  purpose: 'telegram_link';
}

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private bot: Bot | null = null;
  private botUsername: string | null = null;
  constructor(private readonly jwtService: JwtService) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (token) {
      this.bot = new Bot(token, {
        client: {
          baseFetchConfig: {
            agent: new https.Agent({ family: 4 }),
          },
        },
      });
      this.registerHandlers();
    } else {
      this.logger.warn(
        'TELEGRAM_BOT_TOKEN is not set. Telegram bot will not be initialized.',
      );
    }
  }
  onModuleInit() {
    if (!this.bot) {
      return;
    }
    void this.initBot();
  }
  private async initBot() {
    try {
      const me = await this.bot!.api.getMe();
      this.botUsername = me.username ?? null;
      this.logger.log(
        `Telegram bot initialized with username: @${this.botUsername}`,
      );
      void this.bot!.start({
        onStart: () => this.logger.log('Telegram bot polling started.'),
      });
    } catch (error) {
      this.logger.error('Failed to initialize Telegram bot.', error);
    }
  }
  async onModuleDestroy() {
    if (this.bot) {
      await this.bot.stop();
    }
  }
  private registerHandlers() {
    if (!this.bot) {
      return;
    }
    this.bot.command('start', async (ctx) => {
      const token = ctx.match?.trim();
      if (!token) {
        await ctx.reply(
          'Welcome to Subscription Tracker! Please use the link generated in your account settings to connect this chat.',
        );
        return;
      }
      try {
        const payload = this.jwtService.verify<TelegramLinkPayLoad>(token);
        if (payload.purpose !== 'telegram_link' || !payload.sub) {
          await ctx.reply('Invalid linking token.');
          return;
        }
        const chatId = ctx.chat.id.toString();
        await db.orm.public.User.where({ id: payload.sub }).update({
          telegramChatId: chatId,
        });
        this.logger.log(
          `Linked Telegram chatId ${chatId} to userId ${payload.sub}`,
        );
        await ctx.reply(
          'Your Telegram account has been successfully linked! You will now receive subscription renewal reminders here.',
        );
      } catch (error) {
        this.logger.warn('Failed to verify Telegram linking token', error);
        await ctx.reply(
          'This link has expired or is invalid. Please generate a new link in your account.',
        );
      }
    });
  }
  async generateConnectLink(userId: number): Promise<{ url: string }> {
    if (!this.bot || !this.botUsername) {
      throw new Error('Telegram bot is not configured');
    }
    const token = await this.jwtService.signAsync(
      {
        sub: userId,
        purpose: 'telegram_link',
      },
      { expiresIn: '15m' },
    );

    return {
      url: `https://t.me/${this.botUsername}?start=${token}`,
    };
  }
  async sendMessage(chatId: string, text: string): Promise<void> {
    if (!this.bot) {
      throw new Error('Telegram bot is not initialized');
    }
    await this.bot.api.sendMessage(chatId, text, { parse_mode: 'HTML' });
  }
}
