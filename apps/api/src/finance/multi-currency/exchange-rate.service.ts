import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface SetExchangeRateDto {
  baseCurrency: string;
  quoteCurrency: string;
  rate: number;
  source: string;
  expiresAt?: Date | string;
}

export interface ConvertAmountDto {
  amount: number;
  fromCurrency: string;
  toCurrency: string;
  asOf?: Date | string;
}

@Injectable()
export class ExchangeRateService {
  constructor(private readonly prisma: PrismaService) {}

  async setRate(dto: SetExchangeRateDto) {
    const existing = await this.prisma.exchangeRate.findFirst({
      where: {
        baseCurrency: dto.baseCurrency,
        quoteCurrency: dto.quoteCurrency,
      },
      orderBy: { fetchedAt: 'desc' },
    });

    if (existing) {
      await this.prisma.exchangeRate.update({
        where: { id: existing.id },
        data: {
          rate: dto.rate,
          source: dto.source,
          fetchedAt: new Date(),
          expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        },
      });
      return existing.id;
    }

    const rate = await this.prisma.exchangeRate.create({
      data: {
        baseCurrency: dto.baseCurrency,
        quoteCurrency: dto.quoteCurrency,
        rate: dto.rate,
        source: dto.source,
        fetchedAt: new Date(),
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });

    return rate.id;
  }

  async getRate(
    baseCurrency: string,
    quoteCurrency: string,
    asOf?: Date | string,
  ) {
    if (baseCurrency === quoteCurrency) {
      return { rate: 1, baseCurrency, quoteCurrency, fetchedAt: new Date() };
    }

    const where: Record<string, unknown> = {
      baseCurrency,
      quoteCurrency,
    };

    if (asOf) {
      where.fetchedAt = { lte: new Date(asOf) };
    } else {
      where.OR = [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } },
      ];
    }

    const rate = await this.prisma.exchangeRate.findFirst({
      where,
      orderBy: { fetchedAt: 'desc' },
    });

    if (!rate) {
      throw new NotFoundException(
        `No exchange rate found for ${baseCurrency}/${quoteCurrency}`,
      );
    }

    return {
      id: rate.id,
      baseCurrency: rate.baseCurrency,
      quoteCurrency: rate.quoteCurrency,
      rate: Number(rate.rate),
      source: rate.source,
      fetchedAt: rate.fetchedAt,
      expiresAt: rate.expiresAt,
    };
  }

  async convert(dto: ConvertAmountDto) {
    if (dto.fromCurrency === dto.toCurrency) {
      return {
        amount: dto.amount,
        fromCurrency: dto.fromCurrency,
        toCurrency: dto.toCurrency,
        rate: 1,
        convertedAmount: dto.amount,
      };
    }

    const rateInfo = await this.getRate(
      dto.fromCurrency,
      dto.toCurrency,
      dto.asOf,
    );

    const convertedAmount = dto.amount * rateInfo.rate;

    return {
      amount: dto.amount,
      fromCurrency: dto.fromCurrency,
      toCurrency: dto.toCurrency,
      rate: rateInfo.rate,
      convertedAmount,
      fetchedAt: rateInfo.fetchedAt,
    };
  }

  async listRates(baseCurrency?: string) {
    const where: Record<string, unknown> = {};
    if (baseCurrency) {
      where.baseCurrency = baseCurrency;
    }

    const rates = await this.prisma.exchangeRate.findMany({
      where,
      orderBy: [
        { baseCurrency: 'asc' },
        { quoteCurrency: 'asc' },
        { fetchedAt: 'desc' },
      ],
    });

    return (rates as Array<{ id: string; baseCurrency: string; quoteCurrency: string; rate: any; source: string; fetchedAt: Date; expiresAt: Date | null }>).map((r) => ({
      id: r.id,
      baseCurrency: r.baseCurrency,
      quoteCurrency: r.quoteCurrency,
      rate: Number(r.rate),
      source: r.source,
      fetchedAt: r.fetchedAt,
      expiresAt: r.expiresAt,
    }));
  }

  async deleteRate(id: string) {
    const rate = await this.prisma.exchangeRate.findUnique({
      where: { id },
    });

    if (!rate) {
      throw new NotFoundException('Exchange rate not found.');
    }

    return this.prisma.exchangeRate.delete({ where: { id } });
  }
}
