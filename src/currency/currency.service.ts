import { BadRequestException, Injectable } from '@nestjs/common';
import { db } from '../prisma/db';

@Injectable()
export class CurrencyService {
  async getRate(from: string, to: string): Promise<number> {
    from = from.toUpperCase();
    to = to.toUpperCase();
    if (from === to) {
      return 1;
    }
    const cachedRate = await db.orm.public.ExchangeRate.where({
      currencyFrom: from,
      currencyTo: to,
    }).first();
    if (cachedRate) {
      const isFresh =
        new Date().getTime() - cachedRate.updatedAt.getTime() <
        24 * 60 * 60 * 1000;
      if (isFresh) {
        return parseFloat(cachedRate.rate);
      }
    }
    const response = await fetch(`https://open.er-api.com/v6/latest/${from}`);
    if (!response.ok) {
      throw new BadRequestException(`Unsupported currency: ${from}`);
    }
    const data = await response.json();
    const rate = data.rates?.[to];

    if (!rate) {
      throw new BadRequestException(`Unsupported currency: ${to}`);
    }
    if (cachedRate) {
      await db.orm.public.ExchangeRate.where({ id: cachedRate.id }).update({
        rate: rate.toString(),
        updatedAt: new Date(),
      });
    } else {
      await db.orm.public.ExchangeRate.create({
        currencyFrom: from,
        currencyTo: to,
        rate: rate.toString(),
        updatedAt: new Date(),
      });
    }
    return rate;
  }
}
