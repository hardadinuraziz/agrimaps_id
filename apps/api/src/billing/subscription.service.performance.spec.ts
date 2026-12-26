import { describe, expect, it, vi } from 'vitest';
import { SubscriptionService } from './subscription.service.js';

function makeMockPrisma(subscriptions: any[] = []): any {
  return {
    subscription: {
      findMany: vi.fn().mockResolvedValue(subscriptions),
      update: vi.fn().mockImplementation(({ data }: { data: any }) =>
        Promise.resolve({ id: 'sub_updated', ...data }),
      ),
      findUnique: vi.fn().mockResolvedValue(null),
    },
  } as any;
}

function makeMockPricing(): any {
  return {
    getEffectivePriceByKey: vi.fn().mockResolvedValue({
      amount: 2_500_000,
      currency: 'IDR',
    }),
  } as any;
}

function makeMockAccess(): any {
  return {
    requireMembership: vi.fn().mockResolvedValue({ role: 'OWNER' }),
  } as any;
}

const now = new Date();
const pastDue = (id: string, orgId: string) => ({
  id,
  organizationId: orgId,
  userId: null,
  status: 'PAST_DUE',
  gracePeriodEnd: new Date(now.getTime() - 60_000),
});

describe('SubscriptionService performance', () => {
  it('expires a large batch of grace-period subscriptions within a budget', async () => {
    const count = 1000;
    const orgId = 'org-perf';
    const subs = Array.from({ length: count }, (_, i) =>
      pastDue(`sub-${i}`, orgId),
    );
    const prisma = makeMockPrisma(subs);
    const service = new SubscriptionService(
      prisma,
      makeMockAccess(),
      makeMockPricing(),
    );

    const start = process.hrtime.bigint();
    const result = await service.expireGracePeriodSubscriptions(orgId);
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1_000_000;

    expect(result.expired).toBe(count);
    expect(result.expiredSubscriptionIds).toHaveLength(count);
    expect(prisma.subscription.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ organizationId: orgId }),
      }),
    );
    // Should complete well within a reasonable budget for a batch job.
    expect(elapsedMs).toBeLessThan(1000);
  });

  it('expires all subscriptions when no organization filter is given', async () => {
    const count = 500;
    const subs = Array.from({ length: count }, (_, i) =>
      pastDue(`sub-${i}`, `org-${i % 10}`),
    );
    const prisma = makeMockPrisma(subs);
    const service = new SubscriptionService(
      prisma,
      makeMockAccess(),
      makeMockPricing(),
    );

    const start = process.hrtime.bigint();
    const result = await service.expireGracePeriodSubscriptions();
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1_000_000;

    expect(result.expired).toBe(count);
    expect(elapsedMs).toBeLessThan(1000);
  });
});
