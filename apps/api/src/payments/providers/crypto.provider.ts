import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  PaymentProviderInterface,
  ProviderCapabilitiesDeclaration,
  ProviderCapabilities,
  CheckoutSessionRequest,
  CheckoutSessionResult,
  SubscriptionResult,
  CancelResult,
  RefundResult,
  WebhookEventResult,
  PaymentStatusResult,
} from '../payment-provider.interface.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const SUPPORTED_CRYPTO_ASSETS = ['BTC', 'ETH', 'USDT', 'USDC'] as const;
type CryptoAsset = (typeof SUPPORTED_CRYPTO_ASSETS)[number];

const CRYPTO_NETWORKS: Record<CryptoAsset, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  USDT: 'tron',
  USDC: 'ethereum',
};

@Injectable()
export class CryptoProvider extends PaymentProviderInterface {
  private readonly merchantWallet: string;
  private readonly webhookSecret: string;
  private readonly conversionFeeBps = 50; // 0.5% conversion fee

  constructor(private readonly prisma: PrismaService) {
    super();
    this.merchantWallet = process.env.CRYPTO_MERCHANT_WALLET ?? '';
    this.webhookSecret = process.env.CRYPTO_WEBHOOK_SECRET ?? '';
  }

  getProviderName(): string {
    return 'crypto';
  }

  getCapabilities(): ProviderCapabilitiesDeclaration {
    return {
      provider: 'crypto',
      capabilities: [
        ProviderCapabilities.ONE_TIME_PAYMENT,
        ProviderCapabilities.REFUND,
      ],
      supportedCurrencies: ['IDR', 'USD'],
      supportedCountries: ['ID', 'US', 'SG', 'MY', 'TH', 'VN', 'PH'],
      requiresMerchantActivation: false,
      recurringSupported: false,
    };
  }

  async createCheckoutSession(
    request: CheckoutSessionRequest,
  ): Promise<CheckoutSessionResult> {
    const fiatAmount = request.amount;
    const fiatCurrency = request.currency;

    // Determine crypto asset based on fiat currency (default to USDT for stability)
    const asset: CryptoAsset = fiatCurrency === 'IDR' ? 'USDT' : 'USDC';
    const network = CRYPTO_NETWORKS[asset];

    // Get exchange rate (1 crypto asset = X fiat)
    const rate = await this.getExchangeRate(asset, fiatCurrency);
    const amountCrypto = fiatAmount / Number(rate);

    // Create or get user's crypto wallet
    let wallet = await this.prisma.cryptoWallet.findFirst({
      where: { userId: request.userId, asset, network, isActive: true },
    });

    if (!wallet) {
      wallet = await this.prisma.cryptoWallet.create({
        data: {
          userId: request.userId,
          organizationId: request.organizationId,
          asset,
          network,
          address: this.generateWalletAddress(asset, network),
          isActive: true,
        },
      });
    }

    // Create pending crypto payment record
    await this.prisma.cryptoPayment.create({
      data: {
        userId: request.userId,
        organizationId: request.organizationId,
        walletAddress: wallet.address,
        asset,
        network,
        amountCrypto: amountCrypto.toString() as any,
        amountFiat: fiatAmount,
        fiatCurrency,
        exchangeRate: rate.toString() as any,
        status: 'pending',
        requiredConfirmations: 1,
      },
    });

    const paymentUri = `${asset.toLowerCase()}:${wallet.address}?amount=${amountCrypto.toFixed(8)}`;

    return {
      sessionId: `crypto_${wallet.id}`,
      sessionUrl: `https://pay.agrimap.ai/crypto/${wallet.id}`,
      provider: 'crypto',
      status: 'open',
      amount: fiatAmount,
      currency: fiatCurrency,
      createdAt: new Date().toISOString(),
      metadata: {
        userId: request.userId,
        plan: request.plan,
        walletAddress: wallet.address,
        asset,
        network,
        amountCrypto: amountCrypto.toFixed(8),
        exchangeRate: rate.toString(),
        paymentUri,
        ...(request.organizationId ? { organizationId: request.organizationId } : {}),
      },
    };
  }

  async getPaymentStatus(
    paymentId: string,
  ): Promise<PaymentStatusResult> {
    const payment = await this.prisma.cryptoPayment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new NotFoundException(`Crypto payment "${paymentId}" not found.`);
    }

    return {
      paymentId: payment.id,
      status: payment.status,
      amount: Number(payment.amountFiat),
      currency: payment.fiatCurrency,
      paidAt: payment.paidAt ?? undefined,
    };
  }

  async verifyWebhookSignature(
    payload: string | Buffer,
    signature: string | undefined,
    secret: string,
  ): Promise<boolean> {
    if (!signature || !secret) {
      return false;
    }

    try {
      const body = typeof payload === 'string' ? payload : payload.toString('utf8');
      const expected = createHmac('sha256', secret).update(body).digest('hex');
      const received = Buffer.from(signature, 'hex');
      const expectedBuf = Buffer.from(expected, 'hex');

      if (received.length !== expectedBuf.length) {
        return false;
      }
      return timingSafeEqual(received, expectedBuf);
    } catch {
      return false;
    }
  }

  async parseWebhookEvent(
    payload: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookEventResult> {
    const body = typeof payload === 'string' ? payload : payload.toString('utf8');
    const event = JSON.parse(body) as Record<string, unknown>;

    const eventId = String(event.id ?? event.tx_hash ?? event.transaction_hash ?? '');
    const status = String(event.status ?? event.confirmation_status ?? 'pending');
    const txHash = String(event.tx_hash ?? event.transaction_hash ?? '');

    return {
      eventId,
      eventType: status,
      processed: status === 'confirmed' || status === 'completed',
      paymentId: event.payment_id as string | undefined,
    };
  }

  async refundPayment(
    paymentId: string,
    amount?: number,
  ): Promise<RefundResult> {
    const payment = await this.prisma.cryptoPayment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new NotFoundException(`Crypto payment "${paymentId}" not found.`);
    }

    if (payment.status !== 'completed' && payment.status !== 'confirmed') {
      throw new BadRequestException('Cannot refund a non-completed payment.');
    }

    const refundAmount = amount ?? Number(payment.amountFiat);

    await this.prisma.cryptoPayment.update({
      where: { id: paymentId },
      data: {
        status: 'refunded',
        refundAmount,
        refundedAt: new Date(),
      },
    });

    return {
      paymentId: payment.id,
      refundId: `refund_${payment.id}`,
      status: 'refunded',
      amount: refundAmount,
      currency: payment.fiatCurrency,
    };
  }

  async createCustomer(
    email: string,
    metadata?: Record<string, string>,
  ): Promise<{ customerId: string }> {
    throw new BadRequestException('Crypto provider does not support customer creation.');
  }

  async createCustomerPortal(
    customerId: string,
    returnUrl?: string,
  ): Promise<{ portalUrl: string }> {
    throw new BadRequestException('Crypto provider does not support customer portal.');
  }

  async createRecurringSubscription(): Promise<SubscriptionResult> {
    throw new BadRequestException('Crypto provider does not support recurring subscriptions.');
  }

  async cancelSubscription(): Promise<CancelResult> {
    throw new BadRequestException('Crypto provider does not support recurring subscriptions.');
  }

  async updateSubscription(): Promise<SubscriptionResult> {
    throw new BadRequestException('Crypto provider does not support recurring subscriptions.');
  }

  private async getExchangeRate(
    asset: CryptoAsset,
    fiatCurrency: string,
  ): Promise<number> {
    const cacheKey = `${asset}:${fiatCurrency}`;
    const now = new Date();

    // Check for a cached rate
    const cached = await this.prisma.currencyRate.findUnique({
      where: { baseAsset_quoteAsset: { baseAsset: asset, quoteAsset: fiatCurrency } },
    });

    if (cached && cached.expiresAt > now) {
      return Number(cached.rate);
    }

    // Fetch fresh rate (mock implementation - in production use CoinGecko/Binance API)
    const rate = await this.fetchExchangeRate(asset, fiatCurrency);

    await this.prisma.currencyRate.upsert({
      where: { baseAsset_quoteAsset: { baseAsset: asset, quoteAsset: fiatCurrency } },
      create: {
        baseAsset: asset,
        quoteAsset: fiatCurrency,
        rate: rate.toString() as any,
        source: 'mock',
        fetchedAt: now,
        expiresAt: new Date(now.getTime() + 300000), // 5 min cache
      },
      update: {
        rate: rate.toString() as any,
        fetchedAt: now,
        expiresAt: new Date(now.getTime() + 300000),
      },
    });

    return rate;
  }

  private async fetchExchangeRate(
    asset: CryptoAsset,
    fiatCurrency: string,
  ): Promise<number> {
    // Mock exchange rates - in production, call CoinGecko, Binance, or similar API
    const mockRates: Record<string, Record<string, number>> = {
      USDT: { IDR: 15600, USD: 1 },
      USDC: { IDR: 15600, USD: 1 },
      BTC: { IDR: 950000000, USD: 60900 },
      ETH: { IDR: 38000000, USD: 2435 },
    };

    return mockRates[asset]?.[fiatCurrency] ?? 1;
  }

  private generateWalletAddress(asset: CryptoAsset, network: string): string {
    // Mock wallet address generation - in production, use HD wallet derivation
    const prefix = asset === 'BTC' ? 'bc1' : asset === 'ETH' || asset === 'USDC' ? '0x' : 'T';
    const random = Array.from({ length: 40 }, () =>
      '0123456789abcdef'[Math.floor(Math.random() * 16)],
    ).join('');
    return `${prefix}${random}`;
  }
}
