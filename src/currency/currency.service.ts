import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class CurrencyService {
  private readonly logger = new Logger(CurrencyService.name);
  constructor(private readonly redis: RedisService) {}
  async getRate(from: string, to: string): Promise<number> {
    from = from.toUpperCase();
    to = to.toUpperCase();
    if (from === to) {
      return 1;
    }
    const cacheKey = `exchange_rate:${from}:${to}`;
    const cachedRate = await this.redis.get(cacheKey);
    if (cachedRate) {
      this.logger.log(`Cache HIT for ${cacheKey}`);
      return parseFloat(cachedRate);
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
    await this.redis.set(cacheKey, rate.toString(), 'EX', 86400);
    this.logger.log(`Cache MISS for ${cacheKey}, fetched rate: ${rate}`);
    return rate;
  }
}
