import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

@Module({
  providers: [SubscriptionsService],
  controllers: [SubscriptionsController],
  imports: [UsersModule],
})
export class SubscriptionsModule {}
