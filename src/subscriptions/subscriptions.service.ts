import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';

@Injectable()
export class SubscriptionsService {
  async findAll(userId: number) {
    return db.orm.public.Subscription.where({ userId }).all();
  }

  async create(dto: CreateSubscriptionDto, userId: number) {
    return db.orm.public.Subscription.create({
      name: dto.name,
      price: String(dto.price),
      currency: dto.currency,
      billingCycle: dto.billingCycle ?? 'MONTHLY',
      nextBillingDate: dto.nextBillingDate
        ? new Date(dto.nextBillingDate)
        : new Date(),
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
      ...(dto.billingCycle !== undefined && { billingCycle: dto.billingCycle }),
      ...(dto.nextBillingDate !== undefined && {
        nextBillingDate: new Date(dto.nextBillingDate),
      }),
      ...(dto.isActive !== undefined && { isActive: dto.isActive }),
    });
  }

  async remove(id: number, userId: number) {
    const existing = await db.orm.public.Subscription.where({ id }).first();
    if (!existing || existing.userId !== userId) {
      throw new NotFoundException(`Subscription with id ${id} was not found`);
    }

    return db.orm.public.Subscription.where({ id }).delete();
  }
  async getSummary(userId: number) {
    const subIsActive = await db.orm.public.Subscription.where({
      userId,
      isActive: true,
    }).all();
    let monthlyTotal = 0;
    let yearlyTotal = 0;
    for (const sub of subIsActive) {
      const price = parseFloat(sub.price);
      if (sub.billingCycle === 'MONTHLY') {
        monthlyTotal += price;
        yearlyTotal += price * 12;
      } else if (sub.billingCycle === 'YEARLY') {
        yearlyTotal += price;
        monthlyTotal += price / 12;
      }
    }
    return {
      activeSub: subIsActive.length,
      monthlyTotal: Number(monthlyTotal.toFixed(2)),
      yearlyTotal: Number(yearlyTotal.toFixed(2)),
    };
  }
  async countActiveSubscriptions(userId: number): Promise<number> {
    const result = await db.orm.public.Subscription.where({
      userId,
      isActive: true,
    }).aggregate((a) => ({
      count: a.count(),
    }));

    return result.count;
  }
}
