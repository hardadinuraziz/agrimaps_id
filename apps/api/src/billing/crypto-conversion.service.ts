import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

const CONVERSION_FEE_BPS = 50; // 0.5%

@Injectable()
export class CryptoConversionService {
  constructor(private readonly prisma: PrismaService) {}

  async getExchangeRate(
    baseAsset: string,
    quoteAsset: string,
  ): Promise<{ rate: number; source: string; fetchedAt: Date }> {
    const now = new Date();

    const cached = await this.prisma.currencyRate.findUnique({
      where: { baseAsset_quoteAsset: { baseAsset, quoteAsset } },
    });

    if (cached && cached.expiresAt > now) {
      return {
        rate: Number(cached.rate),
        source: cached.source,
        fetchedAt: cached.fetchedAt,
      };
    }

    const rate = await this.fetchExchangeRate(baseAsset, quoteAsset);

    await this.prisma.currencyRate.upsert({
      where: { baseAsset_quoteAsset: { baseAsset, quoteAsset } },
      create: {
        baseAsset,
        quoteAsset,
        rate: rate.toString() as any,
        source: 'mock',
        fetchedAt: now,
        expiresAt: new Date(now.getTime() + 300000),
      },
      update: {
        rate: rate.toString() as any,
        fetchedAt: now,
        expiresAt: new Date(now.getTime() + 300000),
      },
    });

    return { rate, source: 'mock', fetchedAt: now };
  }

  async convertCryptoToFiat(
    userId: string,
    fromAsset: string,
    fromAmount: number,
    toAsset: string,
    organizationId?: string,
  ) {
    const rateResult = await this.getExchangeRate(fromAsset, toAsset);
    const rate = rateResult.rate;

    const grossToAmount = fromAmount * rate;
    const feeAmount = (grossToAmount * CONVERSION_FEE_BPS) / 10000;
    const netToAmount = grossToAmount - feeAmount;

    const conversion = await this.prisma.cryptoConversion.create({
      data: {
        userId,
        organizationId,
        fromAsset,
        fromAmount: fromAmount.toString() as any,
        toAsset,
        toAmount: netToAmount.toString() as any,
        exchangeRate: rate.toString() as any,
        feeAmount: feeAmount.toString() as any,
        feeAsset: toAsset,
        status: 'completed',
        completedAt: new Date(),
      },
    });

    return {
      conversionId: conversion.id,
      fromAsset,
      fromAmount,
      toAsset,
      toAmount: netToAmount,
      exchangeRate: rate,
      feeAmount,
      feeAsset: toAsset,
      status: 'completed',
      completedAt: conversion.completedAt,
      source: rateResult.source,
    };
  }

  async getConversionHistory(
    userId: string,
    organizationId?: string,
    skip = 0,
    take = 50,
  ) {
    const [conversions, total] = await Promise.all([
      this.prisma.cryptoConversion.findMany({
        where: {
          userId,
          ...(organizationId ? { organizationId } : {}),
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.cryptoConversion.count({
        where: {
          userId,
          ...(organizationId ? { organizationId } : {}),
        },
      }),
    ]);

    return {
      data: conversions.map((c: { id: string; fromAsset: string; fromAmount: unknown; toAsset: string; toAmount: unknown; exchangeRate: unknown; feeAmount: unknown; feeAsset: string | null; status: string; createdAt: Date; completedAt: Date | null }) => ({
        id: c.id,
        fromAsset: c.fromAsset,
        fromAmount: Number(c.fromAmount),
        toAsset: c.toAsset,
        toAmount: Number(c.toAmount),
        exchangeRate: Number(c.exchangeRate),
        feeAmount: Number(c.feeAmount),
        feeAsset: c.feeAsset,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
        completedAt: c.completedAt?.toISOString(),
      })),
      total,
      skip,
      take,
    };
  }

  async getWalletBalances(
    userId: string,
    organizationId?: string,
  ) {
    const wallets = await this.prisma.cryptoWallet.findMany({
      where: {
        userId,
        isActive: true,
        ...(organizationId ? { organizationId } : {}),
      },
    });

    const payments = await this.prisma.cryptoPayment.findMany({
      where: {
        userId,
        ...(organizationId ? { organizationId } : {}),
        status: 'completed',
      },
    });

    // Calculate net balance per asset/network
    const balances: Record<string, { asset: string; network: string; balance: number; address: string }> = {};

    for (const wallet of wallets) {
      const key = `${wallet.asset}:${wallet.network}`;
      if (!balances[key]) {
        balances[key] = {
          asset: wallet.asset,
          network: wallet.network,
          balance: 0,
          address: wallet.address,
        };
      }
    }

    for (const payment of payments) {
      const key = `${payment.asset}:${payment.network}`;
      if (balances[key]) {
        balances[key].balance += Number(payment.amountCrypto);
      }
    }

    return Object.values(balances);
  }

  private async fetchExchangeRate(
    baseAsset: string,
    quoteAsset: string,
  ): Promise<number> {
    // Mock exchange rates - in production, call CoinGecko, Binance, or similar API
    const mockRates: Record<string, Record<string, number>> = {
      BTC: { IDR: 950000000, USD: 60900 },
      ETH: { IDR: 38000000, USD: 2435 },
      USDT: { IDR: 15600, USD: 1 },
      USDC: { IDR: 15600, USD: 1 },
    };

    return mockRates[baseAsset]?.[quoteAsset] ?? 1;
  }
}
