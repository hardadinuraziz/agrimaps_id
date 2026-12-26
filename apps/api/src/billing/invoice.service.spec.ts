import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { InvoiceService } from './invoice.service.js';
import type { InvoiceLineItem, InvoiceStatus } from './dto/invoice.dto.js';

function makeMockPrisma(): any {
  const invoices: any[] = [];
  const subscriptions: any[] = [];
  const billingAccounts: any[] = [];
  return {
    subscription: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: any }) => {
        return Promise.resolve(subscriptions.find((s) => s.id === where.id) ?? null);
      }),
    },
    invoice: {
      create: vi.fn().mockImplementation((args: any) => {
        const inv = {
          id: 'inv_' + Date.now(),
          createdAt: new Date(),
          updatedAt: new Date(),
          amount: args.data.amount,
          currency: args.data.currency,
          status: args.data.status,
          taxAmount: args.data.taxAmount,
          totalAmount: args.data.totalAmount,
          billingAccountId: args.data.billingAccountId,
          subscriptionId: args.data.subscriptionId,
          number: args.data.number,
          paidAt: null,
          dueAt: args.data.dueAt,
          metadata: args.data.metadata,
        };
        invoices.push(inv);
        return Promise.resolve(inv);
      }),
      findUnique: vi.fn().mockImplementation(({ where }: { where: any }) => {
        return Promise.resolve(invoices.find((i) => i.id === where.id) ?? null);
      }),
      findFirst: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockImplementation(({ where, orderBy, skip, take }: any) => {
        let result = [...invoices];
        if (where.subscriptionId) {
          result = result.filter((i) => i.subscriptionId === where.subscriptionId);
        }
        if (where.billingAccountId) {
          result = result.filter((i) => i.billingAccountId === where.billingAccountId);
        }
        if (where.status) {
          result = result.filter((i) => i.status === where.status);
        }
        result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        if (skip !== undefined) result = result.slice(skip);
        if (take !== undefined) result = result.slice(0, take);
        return Promise.resolve(result);
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: any; data: any }) => {
        const idx = invoices.findIndex((i) => i.id === where.id);
        if (idx !== -1) {
          invoices[idx] = { ...invoices[idx], ...data, updatedAt: new Date() };
        }
        return Promise.resolve(invoices[idx] ?? {});
      }),
    },
    billingAccount: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: any }) => {
        const found = billingAccounts.find((ba) => {
          if (where.organizationId) return ba.organizationId === where.organizationId;
          if (where.ownerId) return ba.ownerId === where.ownerId;
          return false;
        });
        return Promise.resolve(found ?? null);
      }),
      create: vi.fn().mockImplementation((args: any) => {
        const ba = { id: 'ba_' + Date.now(), ...args.data };
        billingAccounts.push(ba);
        return Promise.resolve(ba);
      }),
    },
    $transaction: vi.fn().mockImplementation(async (fn: any) => fn(this)),
  } as any;
}

describe('InvoiceService - invoice lifecycle', () => {
  let prisma: any;
  let service: InvoiceService;
  let organizationAccess: any;

  const baseSubscription = {
    id: 'sub_123',
    userId: 'user_123',
    organizationId: null,
    plan: 'PRO',
    currency: 'IDR',
    interval: 'MONTHLY',
    amount: 2_500_000,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    organizationAccess = {
      requireMembership: vi.fn().mockResolvedValue(undefined),
    };
    service = new InvoiceService(
      prisma as never,
      organizationAccess as never,
    );
  });

  it('creates an invoice with line items and calculates totals', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_new' });

    const lineItems: InvoiceLineItem[] = [
      { description: 'Pro Plan Monthly', type: 'PLAN', amountMinor: 2_500_000, currency: 'IDR' },
      { description: 'Advanced GIS Add-on', type: 'ADD_ON', amountMinor: 500_000, currency: 'IDR' },
      { description: 'Tax 11%', type: 'TAX', amountMinor: 330_000, currency: 'IDR' },
    ];

    const invoice = await service.createInvoice('user_123', {
      subscriptionId: 'sub_123',
      lineItems,
      discountAmountMinor: 100_000,
      taxAmountMinor: 330_000,
    });

    expect(invoice.subscriptionId).toBe('sub_123');
    expect(invoice.status).toBe('DRAFT');
    expect(invoice.currency).toBe('IDR');
    expect(invoice.metadata.subtotalMinor).toBe(2_500_000 + 500_000 - 100_000);
    expect(invoice.metadata.totalAmountMinor).toBe(2_900_000 + 330_000);
    expect(invoice.lineItems).toHaveLength(3);
    expect(invoice.metadata.kind).toBe('INVOICE');
    expect(invoice.metadata.subtotalMinor).toBe(2_900_000);
  });

  it('creates an invoice without line items using defaults', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_new' });

    const invoice = await service.createInvoice('user_123', {
      subscriptionId: 'sub_123',
    });

    expect(invoice.metadata.subtotalMinor).toBe(0);
    expect(invoice.metadata.totalAmountMinor).toBe(0);
    expect(invoice.lineItems).toEqual([]);
  });

  it('rejects discount exceeding subtotal', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_new' });

    const lineItems: InvoiceLineItem[] = [
      { description: 'Pro Plan', type: 'PLAN', amountMinor: 2_500_000, currency: 'IDR' },
    ];

    await expect(
      service.createInvoice('user_123', {
        subscriptionId: 'sub_123',
        lineItems,
        discountAmountMinor: 3_000_000,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when subscription does not exist', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(null);

    await expect(
      service.createInvoice('user_123', { subscriptionId: 'sub_missing' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('requires organization membership for org subscriptions', async () => {
    const orgSub = { ...baseSubscription, organizationId: 'org_456', userId: null };
    (prisma.subscription.findUnique as any).mockResolvedValue(orgSub);
    (organizationAccess.requireMembership as any).mockRejectedValue(new ForbiddenException('no access'));

    await expect(
      service.createInvoice('user_123', { subscriptionId: 'sub_123' }),
    ).rejects.toThrow(ForbiddenException);
    expect(organizationAccess.requireMembership).toHaveBeenCalledWith('org_456', 'user_123');
  });

  it('rejects invoice creation when actor is not the subscription owner', async () => {
    const otherSub = { ...baseSubscription, userId: 'user_other' };
    (prisma.subscription.findUnique as any).mockResolvedValue(otherSub);

    await expect(
      service.createInvoice('user_123', { subscriptionId: 'sub_123' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('updates invoice status DRAFT -> OPEN -> PAID', async () => {
    const invoice = {
      id: 'inv_1',
      number: 'inv_001',
      status: 'DRAFT',
      amount: 2_500_000,
      currency: 'IDR',
      taxAmount: 0,
      totalAmount: 2_500_000,
      billingAccountId: 'ba_1',
      subscriptionId: 'sub_123',
      paidAt: null,
      dueAt: new Date(),
      metadata: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    (prisma.invoice.findUnique as any)
      .mockResolvedValueOnce(invoice)  // DRAFT
      .mockResolvedValueOnce({ ...invoice, status: 'OPEN' });  // OPEN
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription);
    (prisma.invoice.update as any)
      .mockResolvedValueOnce({ ...invoice, status: 'OPEN' })
      .mockResolvedValueOnce({ ...invoice, status: 'PAID', paidAt: new Date() });

    await service.updateInvoiceStatus('user_123', 'inv_1', {
      status: 'OPEN' as InvoiceStatus,
    });
    const updated = await service.updateInvoiceStatus('user_123', 'inv_1', {
      status: 'PAID' as InvoiceStatus,
      paidAt: '2026-11-26T10:00:00Z',
    });

    expect(updated.status).toBe('PAID');
    expect(updated.paidAt).toBeDefined();
    expect(prisma.invoice.update).toHaveBeenCalledTimes(2);
    expect(prisma.invoice.update).toHaveBeenLastCalledWith({
      where: { id: 'inv_1' },
      data: expect.objectContaining({ status: 'PAID' }),
    });
  });

  it('rejects invalid invoice status transition', async () => {
    const invoice = {
      id: 'inv_1',
      status: 'PAID',
      amount: 2_500_000,
      currency: 'IDR',
      taxAmount: 0,
      totalAmount: 2_500_000,
      billingAccountId: 'ba_1',
      subscriptionId: 'sub_123',
      paidAt: new Date(),
      dueAt: new Date(),
      metadata: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    (prisma.invoice.findUnique as any).mockResolvedValue(invoice);

    await expect(
      service.updateInvoiceStatus('user_123', 'inv_1', { status: 'DRAFT' as InvoiceStatus }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when invoice does not exist for status update', async () => {
    (prisma.invoice.findUnique as any).mockResolvedValue(null);

    await expect(
      service.updateInvoiceStatus('user_123', 'inv_missing', { status: 'PAID' as InvoiceStatus }),
    ).rejects.toThrow(NotFoundException);
  });

  it('lists invoices for a subscription', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription);
    (prisma.invoice.findMany as any).mockResolvedValue([
      { id: 'inv_1', number: 'inv_001', status: 'PAID', amount: 2_500_000, currency: 'IDR', taxAmount: 0, totalAmount: 2_500_000, billingAccountId: 'ba_1', subscriptionId: 'sub_123', paidAt: null, dueAt: null, metadata: {}, createdAt: new Date(), updatedAt: new Date() },
    ]);

    const invoices = await service.listInvoices('user_123', { subscriptionId: 'sub_123' });
    expect(invoices).toHaveLength(1);
    expect(invoices[0].number).toBe('inv_001');
  });

  it('lists invoices for an organization with membership check', async () => {
    (organizationAccess.requireMembership as any).mockResolvedValue(undefined);
    (prisma.billingAccount.findFirst as any).mockResolvedValue({ id: 'ba_org' });
    (prisma.invoice.findMany as any).mockResolvedValue([]);

    await service.listInvoices('user_123', { organizationId: 'org_456' });
    expect(organizationAccess.requireMembership).toHaveBeenCalledWith('org_456', 'user_123');
  });

  it('gets a single invoice with authorization', async () => {
    const invoice = {
      id: 'inv_1',
      number: 'inv_001',
      status: 'PAID',
      amount: 2_500_000,
      currency: 'IDR',
      taxAmount: 0,
      totalAmount: 2_500_000,
      billingAccountId: 'ba_1',
      subscriptionId: 'sub_123',
      paidAt: new Date(),
      dueAt: null,
      metadata: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    (prisma.invoice.findUnique as any).mockResolvedValue(invoice);
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription);

    const result = await service.getInvoice('user_123', 'inv_1');
    expect(result.id).toBe('inv_1');
    expect(result.number).toBe('inv_001');
  });

  it('throws NotFoundException when getting missing invoice', async () => {
    (prisma.invoice.findUnique as any).mockResolvedValue(null);

    await expect(
      service.getInvoice('user_123', 'inv_missing'),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects invoice access when actor is not the subscription owner', async () => {
    const invoice = {
      id: 'inv_1',
      status: 'PAID',
      amount: 2_500_000,
      currency: 'IDR',
      taxAmount: 0,
      totalAmount: 2_500_000,
      billingAccountId: 'ba_1',
      subscriptionId: 'sub_123',
      paidAt: null,
      dueAt: null,
      metadata: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const otherSub = { ...baseSubscription, userId: 'user_other' };
    (prisma.invoice.findUnique as any).mockResolvedValue(invoice);
    (prisma.subscription.findUnique as any).mockResolvedValue(otherSub);

    await expect(
      service.getInvoice('user_123', 'inv_1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('preserves immutable snapshot: line items and totals unchanged on status update', async () => {
    const invoice = {
      id: 'inv_1',
      status: 'DRAFT',
      amount: 2_500_000,
      currency: 'IDR',
      taxAmount: 275_000,
      totalAmount: 2_775_000,
      billingAccountId: 'ba_1',
      subscriptionId: 'sub_123',
      paidAt: null,
      dueAt: null,
      metadata: { lineItems: [{ description: 'Pro', type: 'PLAN', amountMinor: 2_500_000, currency: 'IDR' }], subtotalMinor: 2_500_000 },
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    (prisma.invoice.findUnique as any)
      .mockResolvedValueOnce(invoice)  // DRAFT
      .mockResolvedValueOnce({ ...invoice, status: 'OPEN' });  // OPEN
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription);
    (prisma.invoice.update as any)
      .mockResolvedValueOnce({ ...invoice, status: 'OPEN' })
      .mockResolvedValueOnce({ ...invoice, status: 'PAID' });

    await service.updateInvoiceStatus('user_123', 'inv_1', {
      status: 'OPEN' as InvoiceStatus,
    });
    const result = await service.updateInvoiceStatus('user_123', 'inv_1', {
      status: 'PAID' as InvoiceStatus,
    });

    expect(result.status).toBe('PAID');
    expect(result.metadata.subtotalMinor).toBe(2_500_000);
    expect(result.metadata.lineItems[0].amountMinor).toBe(2_500_000);
  });
});
