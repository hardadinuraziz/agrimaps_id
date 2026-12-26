import {
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

type Period = 'day' | 'week' | 'month' | 'year';

interface InvoiceRow {
  id: string;
  totalAmount: number;
  currency: string;
  status: string;
  paidAt: Date | null;
  billingAccountId: string;
  createdAt: Date;
}

interface PaymentRow {
  id: string;
  amount: number;
  currency: string;
  status: string;
  paidAt: Date | null;
  billingAccountId: string;
  createdAt: Date;
}

interface CryptoPaymentRow {
  id: string;
  amountFiat: bigint | number;
  fiatCurrency: string;
  status: string;
  paidAt: Date | null;
  organizationId: string | null;
  asset: string;
  amountCrypto: bigint | number;
  createdAt: Date;
}

interface ConversionRow {
  id: string;
  feeAmount: bigint | number;
  status: string;
  completedAt: Date | null;
  createdAt: Date;
}

interface OrganizationRow {
  id: string;
  name: string;
}

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async getCashFlowSummary(
    userId: string,
    organizationId?: string,
    period: Period = 'month',
  ) {
    if (organizationId) {
      await this.organizationAccess.requireMembership(organizationId, userId);
    }

    const now = new Date();
    const periodStart = this.getPeriodStart(now, period);
    const periodEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const [invoices, payments, cryptoPayments, conversions] = await Promise.all([
      this.prisma.invoice.findMany({
        where: {
          ...(organizationId ? { billingAccount: { organizationId } } : {}),
          status: 'PAID',
          paidAt: { gte: periodStart, lte: periodEnd },
        },
      }) as Promise<InvoiceRow[]>,
      this.prisma.payment.findMany({
        where: {
          ...(organizationId ? { billingAccount: { organizationId } } : {}),
          status: 'PAID',
          paidAt: { gte: periodStart, lte: periodEnd },
        },
      }) as Promise<PaymentRow[]>,
      this.prisma.cryptoPayment.findMany({
        where: {
          ...(organizationId ? { organizationId } : {}),
          status: 'completed',
          paidAt: { gte: periodStart, lte: periodEnd },
        },
      }) as Promise<CryptoPaymentRow[]>,
      this.prisma.cryptoConversion.findMany({
        where: {
          userId,
          ...(organizationId ? { organizationId } : {}),
          status: 'completed',
          completedAt: { gte: periodStart, lte: periodEnd },
        },
      }) as Promise<ConversionRow[]>,
    ]);

    const totalRevenue =
      invoices.reduce((sum: number, inv: InvoiceRow) => sum + inv.totalAmount, 0)
      + payments.reduce((sum: number, p: PaymentRow) => sum + p.amount, 0)
      + cryptoPayments.reduce(
        (sum: number, p: CryptoPaymentRow) => sum + Number(p.amountFiat),
        0,
      );

    const totalPlatformFees = conversions.reduce(
      (sum: number, c: ConversionRow) => sum + Number(c.feeAmount),
      0,
    );

    const netRevenue = totalRevenue - totalPlatformFees;

    return {
      period,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
      totalRevenue,
      totalPlatformFees,
      netRevenue,
      invoiceCount: invoices.length,
      paymentCount: payments.length,
      cryptoPaymentCount: cryptoPayments.length,
      conversionCount: conversions.length,
      currency: 'IDR',
    };
  }

  async getRevenueByPeriod(
    userId: string,
    organizationId?: string,
    period: Period = 'month',
    months = 6,
  ) {
    if (organizationId) {
      await this.organizationAccess.requireMembership(organizationId, userId);
    }

    const now = new Date();
    const data: Array<{
      period: string;
      revenue: number;
      invoiceCount: number;
      paymentCount: number;
      cryptoPaymentCount: number;
    }> = [];

    for (let i = months - 1; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);

      const [invoices, payments, cryptoPayments] = await Promise.all([
        this.prisma.invoice.findMany({
          where: {
            ...(organizationId ? { billingAccount: { organizationId } } : {}),
            status: 'PAID',
            paidAt: { gte: monthStart, lte: monthEnd },
          },
        }) as Promise<InvoiceRow[]>,
        this.prisma.payment.findMany({
          where: {
            ...(organizationId ? { billingAccount: { organizationId } } : {}),
            status: 'PAID',
            paidAt: { gte: monthStart, lte: monthEnd },
          },
        }) as Promise<PaymentRow[]>,
        this.prisma.cryptoPayment.findMany({
          where: {
            ...(organizationId ? { organizationId } : {}),
            status: 'completed',
            paidAt: { gte: monthStart, lte: monthEnd },
          },
        }) as Promise<CryptoPaymentRow[]>,
      ]);

      const revenue =
        invoices.reduce((sum: number, inv: InvoiceRow) => sum + inv.totalAmount, 0)
        + payments.reduce((sum: number, p: PaymentRow) => sum + p.amount, 0)
        + cryptoPayments.reduce(
          (sum: number, p: CryptoPaymentRow) => sum + Number(p.amountFiat),
          0,
        );

      data.push({
        period: monthStart.toISOString().slice(0, 7),
        revenue,
        invoiceCount: invoices.length,
        paymentCount: payments.length,
        cryptoPaymentCount: cryptoPayments.length,
      });
    }

    return data;
  }

  async getTransactionHistory(
    userId: string,
    organizationId?: string,
    skip = 0,
    take = 50,
  ) {
    if (organizationId) {
      await this.organizationAccess.requireMembership(organizationId, userId);
    }

    const [invoices, payments, cryptoPayments] = await Promise.all([
      this.prisma.invoice.findMany({
        where: {
          ...(organizationId ? { billingAccount: { organizationId } } : {}),
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }) as Promise<InvoiceRow[]>,
      this.prisma.payment.findMany({
        where: {
          ...(organizationId ? { billingAccount: { organizationId } } : {}),
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }) as Promise<PaymentRow[]>,
      this.prisma.cryptoPayment.findMany({
        where: {
          ...(organizationId ? { organizationId } : {}),
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }) as Promise<CryptoPaymentRow[]>,
    ]);

    const transactions: Array<{
      id: string;
      type: string;
      status: string;
      amount: number;
      currency: string;
      createdAt: string;
      paidAt: string | undefined;
      organizationId: string | null;
      cryptoAsset?: string;
      cryptoAmount?: number;
    }> = [
      ...invoices.map((inv: InvoiceRow) => ({
        id: inv.id,
        type: 'invoice',
        status: inv.status,
        amount: inv.totalAmount,
        currency: inv.currency,
        createdAt: inv.createdAt.toISOString(),
        paidAt: inv.paidAt?.toISOString(),
        organizationId: inv.billingAccountId,
      })),
      ...payments.map((p: PaymentRow) => ({
        id: p.id,
        type: 'payment',
        status: p.status,
        amount: p.amount,
        currency: p.currency,
        createdAt: p.createdAt.toISOString(),
        paidAt: p.paidAt?.toISOString(),
        organizationId: p.billingAccountId,
      })),
      ...cryptoPayments.map((p: CryptoPaymentRow) => ({
        id: p.id,
        type: 'crypto_payment',
        status: p.status,
        amount: Number(p.amountFiat),
        currency: p.fiatCurrency,
        createdAt: p.createdAt.toISOString(),
        paidAt: p.paidAt?.toISOString(),
        cryptoAsset: p.asset,
        cryptoAmount: Number(p.amountCrypto),
        organizationId: p.organizationId,
      })),
    ];

    transactions.sort(
      (a: { createdAt: string }, b: { createdAt: string }) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return {
      data: transactions.slice(0, take),
      total: transactions.length,
      skip,
      take,
    };
  }

  async getPlatformFinanceOverview(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'ADMIN') {
      throw new ForbiddenException('Platform finance overview requires ADMIN role.');
    }

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [allInvoices, allPayments, allCryptoPayments, allConversions, allOrganizations] =
      await Promise.all([
        this.prisma.invoice.findMany({
          where: { status: 'PAID', paidAt: { gte: monthStart } },
        }) as Promise<InvoiceRow[]>,
        this.prisma.payment.findMany({
          where: { status: 'PAID', paidAt: { gte: monthStart } },
        }) as Promise<PaymentRow[]>,
        this.prisma.cryptoPayment.findMany({
          where: { status: 'completed', paidAt: { gte: monthStart } },
        }) as Promise<CryptoPaymentRow[]>,
        this.prisma.cryptoConversion.findMany({
          where: { status: 'completed', completedAt: { gte: monthStart } },
        }) as Promise<ConversionRow[]>,
        this.prisma.organization.findMany() as Promise<OrganizationRow[]>,
      ]);

    const totalRevenue =
      allInvoices.reduce((sum: number, inv: InvoiceRow) => sum + inv.totalAmount, 0)
      + allPayments.reduce((sum: number, p: PaymentRow) => sum + p.amount, 0)
      + allCryptoPayments.reduce(
        (sum: number, p: CryptoPaymentRow) => sum + Number(p.amountFiat),
        0,
      );

    const totalPlatformFees = allConversions.reduce(
      (sum: number, c: ConversionRow) => sum + Number(c.feeAmount),
      0,
    );

    const revenueByOrganization = allOrganizations.map((org: OrganizationRow) => {
      const orgInvoices = allInvoices.filter(
        (inv: InvoiceRow) => inv.billingAccountId === org.id,
      );
      const orgPayments = allPayments.filter(
        (p: PaymentRow) => p.billingAccountId === org.id,
      );
      const orgCrypto = allCryptoPayments.filter(
        (p: CryptoPaymentRow) => p.organizationId === org.id,
      );

      return {
        organizationId: org.id,
        organizationName: org.name,
        revenue:
          orgInvoices.reduce((sum: number, inv: InvoiceRow) => sum + inv.totalAmount, 0)
          + orgPayments.reduce((sum: number, p: PaymentRow) => sum + p.amount, 0)
          + orgCrypto.reduce(
            (sum: number, p: CryptoPaymentRow) => sum + Number(p.amountFiat),
            0,
          ),
      };
    });

    return {
      period: 'month',
      periodStart: monthStart.toISOString(),
      totalRevenue,
      totalPlatformFees,
      netRevenue: totalRevenue - totalPlatformFees,
      totalOrganizations: allOrganizations.length,
      revenueByOrganization,
    };
  }

  private getPeriodStart(now: Date, period: Period): Date {
    switch (period) {
      case 'day':
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
      case 'week': {
        const day = now.getDay();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
      }
      case 'month':
        return new Date(now.getFullYear(), now.getMonth(), 1);
      case 'year':
        return new Date(now.getFullYear(), 0, 1);
      default:
        return new Date(now.getFullYear(), now.getMonth(), 1);
    }
  }
}
