import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CurrencyService } from '../currency/currency.service';
import { db } from '../prisma/db';
import { UsersService } from '../users/users.service';
import { SubscriptionsService } from './subscriptions.service';
jest.mock('../prisma/db', () => ({
  db: {
    orm: {
      public: {
        Subscription: {
          where: jest.fn(),
        },
      },
    },
  },
}));
const mockCurrencyService = {
  getRate: jest.fn(),
};
const mockUsersService = {
  findById: jest.fn(),
};

describe('SubscriptionsService', () => {
  let service: SubscriptionsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionsService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: CurrencyService, useValue: mockCurrencyService },
      ],
    }).compile();

    service = module.get<SubscriptionsService>(SubscriptionsService);
  });

  it('should calculate monthly and yearly summary with currency conversion', async () => {
    mockUsersService.findById.mockResolvedValue({ id: 1, baseCurrency: 'USD' });
    mockCurrencyService.getRate.mockResolvedValue(2);
    (db.orm.public.Subscription.where as jest.Mock).mockReturnValue({
      all: jest.fn().mockResolvedValue([
        {
          price: '10',
          currency: 'EUR',
          billingCycle: 'MONTHLY',
          isActive: true,
        },
      ]),
    });
    const result = await service.getSummary(1);
    expect(result).toEqual({
      baseCurrency: 'USD',
      activeSub: 1,
      monthlyTotal: 20,
      yearlyTotal: 240,
    });
  });
  it('should throw NotFoundException if user is not found', async () => {
    mockUsersService.findById.mockResolvedValue(null);
    await expect(service.getSummary(1)).rejects.toThrow(NotFoundException);
  });
});
