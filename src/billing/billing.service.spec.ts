import { getQueueToken } from '@nestjs/bullmq';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { db } from '../prisma/db';
import { BillingService } from './billing.service';

const mockConstructEvent = jest.fn();

jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    webhooks: {
      constructEvent: mockConstructEvent,
    },
  }));
});
jest.mock('../prisma/db', () => ({
  db: {
    orm: {
      public: {
        PaymentEvent: {
          where: jest.fn(),
          create: jest.fn(),
        },
        User: {
          where: jest.fn(),
        },
      },
    },
  },
}));
const mockQueue = {
  add: jest.fn(),
};

describe('BillingService', () => {
  let service: BillingService;

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_dummy';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingService,
        { provide: getQueueToken('notifications'), useValue: mockQueue },
      ],
    }).compile();

    service = module.get<BillingService>(BillingService);
  });
  it('should upgrade user to PRO and enqueue notification on valid checkout.session.completed', async () => {
    (db.orm.public.PaymentEvent.where as jest.Mock).mockReturnValue({
      first: jest.fn().mockResolvedValue(null),
    });
    mockConstructEvent.mockReturnValue({
      id: 'evt_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_1',
          metadata: { userId: '1' },
          amount_total: 999,
          currency: 'usd',
          payment_status: 'paid',
        },
      },
    });

    const mockUserUpdate = jest.fn();
    (db.orm.public.User.where as jest.Mock).mockReturnValue({
      update: mockUserUpdate,
      first: jest.fn().mockResolvedValue({ id: 1, telegramChatId: '12345' }),
    });
    await service.handleWebhook('valid_sig', Buffer.from('{}'));

    expect(db.orm.public.PaymentEvent.create).toHaveBeenCalledTimes(1);
    expect(mockUserUpdate).toHaveBeenCalledWith({ plan: 'PRO' });
    expect(mockQueue.add).toHaveBeenCalledWith(
      'pro-activated',
      { userId: 1, telegramChatId: '12345' },
      expect.any(Object),
    );
  });
  it('should throw BadRequestException when webhook signature is invalid', async () => {
    mockConstructEvent.mockImplementation(() => {
      throw new Error('Invalid signature');
    });

    await expect(
      service.handleWebhook('invalid_sig', Buffer.from('{}')),
    ).rejects.toThrow(BadRequestException);
  });
  it('should ignore duplicate webhook event (idempotency)', async () => {
    mockConstructEvent.mockReturnValue({
      id: 'evt_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_1',
          metadata: { userId: '1' },
          amount_total: 999,
          currency: 'usd',
          payment_status: 'paid',
        },
      },
    });
    (db.orm.public.PaymentEvent.where as jest.Mock).mockReturnValue({
      first: jest.fn().mockResolvedValue({ id: 10, stripeEventId: 'evt_1' }),
    });
    await service.handleWebhook('valid_sig', Buffer.from('{}'));

    expect(db.orm.public.PaymentEvent.create).not.toHaveBeenCalled();
    expect(db.orm.public.User.where).not.toHaveBeenCalled();
    expect(mockQueue.add).not.toHaveBeenCalled();
  });
});
