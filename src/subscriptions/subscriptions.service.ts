import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';

@Injectable()
export class SubscriptionsService {
  async findAll(userId: number) {
    return db.orm.public.Subscription.where({ userId }).all();
  }

  async create(name: string, price: string, currency: string, userId: number) {
    return db.orm.public.Subscription.create({
      name,
      price,
      currency,
      billingCycle: 'MONTHLY',
      nextBillingDate: new Date(),
      userId: userId,
    });
  }
  async update(id: number, userId: number, dto: UpdateSubscriptionDto) {
    const existing = await db.orm.public.Subscription.where({ id }).first();
    if (!existing || existing.userId !== userId) {
      throw new NotFoundException(`Subscription with id ${id} was not found`);
    }

    return db.orm.public.Subscription.where({ id }).update({
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.price !== undefined && { price: String(dto.price) }),
      ...(dto.currency !== undefined && { currency: dto.currency }),
    });
  }

  async remove(id: number, userId: number) {
    const existing = await db.orm.public.Subscription.where({ id }).first();
    if (!existing || existing.userId !== userId) {
      throw new NotFoundException(`Subscription with id ${id} was not found`);
    }

    return db.orm.public.Subscription.where({ id }).delete();
  }
}
