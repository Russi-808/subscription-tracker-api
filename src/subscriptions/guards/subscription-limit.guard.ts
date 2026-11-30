import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UsersService } from '../../users/users.service';
import { SubscriptionsService } from '../subscriptions.service';

@Injectable()
export class SubscriptionLimitGuard implements CanActivate {
  constructor(
    private readonly subscriptionsService: SubscriptionsService,
    private readonly usersService: UsersService,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.userId;
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException(`User with id: ${userId} not found`);
    }
    if (user.plan === 'PRO') {
      return true;
    }
    if (user.plan === 'FREE') {
      const activeSubscriptionsCount =
        await this.subscriptionsService.countActiveSubscriptions(userId);
      if (activeSubscriptionsCount >= 3) {
        throw new ForbiddenException(
          'You have reached the maximum number of active subscriptions.',
        );
      }
    }
    return true;
  }
}
