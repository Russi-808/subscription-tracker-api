import { Module } from '@nestjs/common';
import { CurrencyModule } from '../currency/currency.module';
import { UsersModule } from '../users/users.module';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

@Module({
  providers: [SubscriptionsService],
  controllers: [SubscriptionsController],
  imports: [UsersModule, CurrencyModule],
})
export class SubscriptionsModule {}
