import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { CurrencyModule } from './currency/currency.module';

@Module({
  imports: [SubscriptionsModule, UsersModule, AuthModule, CurrencyModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
