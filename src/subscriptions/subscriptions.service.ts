import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
export interface Subscription {
  id: number;
  name: string;
  price: number;
  currency: string;
}
@Injectable()
export class SubscriptionsService {
  private subscriptions: Subscription[] = [];
  constructor() {}
  findAll(): Subscription[] {
    return this.subscriptions;
  }
  create(name: string, price: number, currency: string): Subscription {
    const newSubscription: Subscription = {
      id: Date.now(),
      name,
      price,
      currency,
    };

    this.subscriptions.push(newSubscription);
    return newSubscription;
  }
  remove(id: number): Subscription[] {
    const index = this.subscriptions.findIndex((sub) => sub.id === id);

    if (index === -1) {
      throw new NotFoundException(`Subscription with id ${id} was not found`);
    }

    const [deletedSubscription] = this.subscriptions.splice(index, 1);
    return [deletedSubscription];
  }
  update(id: number, dto: UpdateSubscriptionDto): Subscription {
    const index = this.subscriptions.findIndex((sub) => sub.id === id);

    if (index === -1) {
      throw new NotFoundException(`Subscription with id ${id} was not found`);
    }
    this.subscriptions[index] = {
      ...this.subscriptions[index],
      ...dto,
    };

    return this.subscriptions[index];
  }
}
