import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type { InvoiceLineItem, InvoiceStatus } from './dto/invoice.dto.js';

export type InvoiceDetail = {
  id: string;
  number: string;
  status: InvoiceStatus;
  amount: number;
  currency: string;
  taxAmount: number;
  totalAmount: number;
  paidAt: string | null;
  dueAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  subscriptionId: string | null;
  billingAccountId: string;
  lineItems: InvoiceLineItem[];
  discountAmount: number;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

/**
 * InvoiceService manages invoices with immutable snapshots. Every invoice
 * preserves line items, add-ons, discounts, taxes, and totals as they were
 * at the time of billing. Invoice data is never mutated after creation except
 * for status transitions (OPEN -> PAID/VOID/REFUNDED) and paidAt timestamps.
 */
@Injectable()
export class InvoiceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async createInvoice(
    actorId: string,
    dto: {
      subscriptionId: string;
      lineItems?: InvoiceLineItem[];
      discountAmountMinor?: number;
      taxAmountMinor?: number;
      dueAt?: string;
      periodStart?: string;
      periodEnd?: string;
    },
  ): Promise<InvoiceDetail> {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: dto.subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    // Authorization: organization subscriptions require membership.
    if (subscription.organizationId) {
      await this.organizationAccess.requireMembership(
        subscription.organizationId,
        actorId,
      );
    } else if (subscription.userId && subscription.userId !== actorId) {
      throw new ForbiddenException(
        'You do not have permission to invoice this subscription.',
      );
    }

    const currency = (subscription.currency ?? 'IDR') as string;
    const lineItems = dto.lineItems ?? [];

    // ---- Calculate totals from line items -----------------------------------

    const planAmount = lineItems
      .filter((item) => item.type === 'PLAN')
      .reduce((sum, item) => sum + item.amountMinor, 0);
    const addOnAmount = lineItems
      .filter((item) => item.type === 'ADD_ON')
      .reduce((sum, item) => sum + item.amountMinor, 0);
    const discountAmount = dto.discountAmountMinor ?? lineItems
      .filter((item) => item.type === 'DISCOUNT')
      .reduce((sum, item) => sum + item.amountMinor, 0);
    const taxAmount = dto.taxAmountMinor ?? lineItems
      .filter((item) => item.type === 'TAX')
      .reduce((sum, item) => sum + item.amountMinor, 0);

    const subtotalMinor = planAmount + addOnAmount - discountAmount;
    const totalAmountMinor = subtotalMinor + taxAmount;

    if (totalAmountMinor < 0) {
      throw new BadRequestException('Discount cannot exceed subtotal.');
    }

    // ---- Create invoice with immutable snapshot -----------------------------

    const invoiceNumber = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date();
    const periodStart = dto.periodStart ? new Date(dto.periodStart) : now;
    const periodEnd = dto.periodEnd ? new Date(dto.periodEnd) : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const dueAt = dto.dueAt ? new Date(dto.dueAt) : periodEnd;

    const billingAccount = await this.ensureBillingAccount(
      subscription.userId ?? '',
      subscription.organizationId,
    );

    const invoice = await this.prisma.invoice.create({
      data: {
        billingAccountId: billingAccount.id,
        subscriptionId: dto.subscriptionId,
        number: invoiceNumber,
        status: 'DRAFT',
        amount: totalAmountMinor,
        currency,
        taxAmount,
        totalAmount: totalAmountMinor,
        dueAt,
        metadata: {
          kind: 'INVOICE',
          subscriptionId: dto.subscriptionId,
          plan: subscription.plan,
          lineItems,
          discountAmount,
          taxAmount,
          subtotalMinor,
          totalAmountMinor,
          periodStart: periodStart.toISOString(),
          periodEnd: periodEnd.toISOString(),
          customerId: subscription.userId,
          organizationId: subscription.organizationId,
        },
      },
    });

    return this.mapToInvoiceDetail(invoice);
  }

  /** Update invoice status (OPEN -> PAID/VOID/REFUNDED). */
  async updateInvoiceStatus(
    actorId: string,
    invoiceId: string,
    dto: {
      status: InvoiceStatus;
      paidAt?: string;
      providerPaymentId?: string;
      provider?: string;
    },
  ): Promise<InvoiceDetail> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found.');
    }

    // Authorization
    const subscription = invoice.subscriptionId
      ? (await this.prisma.subscription.findUnique({
          where: { id: invoice.subscriptionId },
        })) as Record<string, any> | null
      : null;
    if (subscription?.organizationId) {
      await this.organizationAccess.requireMembership(
        subscription.organizationId,
        actorId,
      );
    } else if (subscription?.userId && subscription.userId !== actorId) {
      throw new ForbiddenException(
        'You do not have permission to update this invoice.',
      );
    }

    const validTransitions: Record<string, string[]> = {
      DRAFT: ['OPEN', 'VOID'],
      OPEN: ['PAID', 'VOID'],
      PAID: ['REFUNDED'],
      VOID: [],
      REFUNDED: [],
    };
    const allowed = validTransitions[invoice.status] ?? [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid invoice status transition: ${invoice.status} -> ${dto.status}.`,
      );
    }

    const data: Record<string, unknown> = { status: dto.status };
    if (dto.status === 'PAID' && dto.paidAt) {
      data.paidAt = new Date(dto.paidAt);
    }
    if (dto.providerPaymentId) {
      const meta = (invoice.metadata ?? {}) as Record<string, unknown>;
      data.metadata = {
        ...meta,
        providerPaymentId: dto.providerPaymentId,
        provider: dto.provider,
        updatedAt: new Date().toISOString(),
      };
    }

    const updated = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data,
    });

    return this.mapToInvoiceDetail(updated);
  }

  /** List invoices for a subscription or billing account. */
  async listInvoices(actorId: string, options: {
    subscriptionId?: string;
    organizationId?: string;
    status?: InvoiceStatus;
    skip?: number;
    take?: number;
  }): Promise<InvoiceDetail[]> {
    const where: Record<string, unknown> = {};
    if (options.subscriptionId) {
      where.subscriptionId = options.subscriptionId;
      const subscription = (await this.prisma.subscription.findUnique({
        where: { id: options.subscriptionId },
      })) as Record<string, any> | null;
      if (!subscription) throw new NotFoundException('Subscription not found.');
      if (subscription.organizationId) {
        await this.organizationAccess.requireMembership(
          subscription.organizationId,
          actorId,
        );
      } else if (subscription.userId && subscription.userId !== actorId) {
        throw new ForbiddenException(
          'You do not have permission to list these invoices.',
        );
      }
    } else if (options.organizationId) {
      await this.organizationAccess.requireMembership(
        options.organizationId,
        actorId,
      );
      const billingAccount = await this.prisma.billingAccount.findFirst({
        where: { organizationId: options.organizationId },
      });
      if (billingAccount) {
        where.billingAccountId = billingAccount.id;
      }
    } else {
      const billingAccount = await this.prisma.billingAccount.findFirst({
        where: { ownerId: actorId },
      });
      if (billingAccount) {
        where.billingAccountId = billingAccount.id;
      }
    }
    if (options.status) {
      where.status = options.status;
    }

    const invoices = await this.prisma.invoice.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: options.skip,
      take: options.take,
    });

    return invoices.map((inv: any) => this.mapToInvoiceDetail(inv));
  }

  /** Get a single invoice by ID. */
  async getInvoice(actorId: string, invoiceId: string): Promise<InvoiceDetail> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found.');
    }

    const subscription = invoice.subscriptionId
      ? (await this.prisma.subscription.findUnique({
          where: { id: invoice.subscriptionId },
        })) as Record<string, any> | null
      : null;
    if (subscription?.organizationId) {
      await this.organizationAccess.requireMembership(
        subscription.organizationId,
        actorId,
      );
    } else if (subscription?.userId && subscription.userId !== actorId) {
      throw new ForbiddenException(
        'You do not have permission to view this invoice.',
      );
    }

    return this.mapToInvoiceDetail(invoice);
  }

  // ---- Private helpers ------------------------------------------------------

  private async ensureBillingAccount(
    userId: string,
    organizationId?: string,
  ) {
    const where = organizationId ? { organizationId } : { ownerId: userId };
    const existing = await this.prisma.billingAccount.findFirst({ where });
    if (existing) return existing;

    return this.prisma.billingAccount.create({
      data: organizationId
        ? {
            type: 'organization',
            organizationId,
            email: `${userId ?? 'org'}@agrimap.ai`,
            name: `Organization ${organizationId}`,
            currency: 'IDR',
          }
        : {
            type: 'individual',
            ownerId: userId,
            email: `${userId ?? 'user'}@agrimap.ai`,
            name: `User ${userId ?? 'unknown'}`,
            currency: 'IDR',
          },
    });
  }

  private mapToInvoiceDetail(invoice: any): InvoiceDetail {
    const metadata = (invoice.metadata ?? {}) as Record<string, unknown>;
    return {
      id: invoice.id,
      number: invoice.number,
      status: invoice.status as InvoiceStatus,
      amount: Number(invoice.amount),
      currency: invoice.currency,
      taxAmount: Number(invoice.taxAmount),
      totalAmount: Number(invoice.totalAmount),
      paidAt: invoice.paidAt ? invoice.paidAt.toISOString() : null,
      dueAt: invoice.dueAt ? invoice.dueAt.toISOString() : null,
      periodStart: metadata.periodStart as string | null,
      periodEnd: metadata.periodEnd as string | null,
      subscriptionId: invoice.subscriptionId ?? null,
      billingAccountId: invoice.billingAccountId,
      lineItems: (metadata.lineItems as InvoiceLineItem[]) ?? [],
      discountAmount: Number(metadata.discountAmount ?? 0),
      metadata,
      createdAt: invoice.createdAt.toISOString(),
      updatedAt: invoice.updatedAt.toISOString(),
    };
  }
}
