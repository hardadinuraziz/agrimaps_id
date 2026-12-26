import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface CreateCryptoAssetDto {
  symbol: string;
  name: string;
  network: string;
  chainId?: number;
  contractAddress?: string;
  decimals?: number;
}

export interface CreateCryptoWalletReferenceDto {
  financeEntityId: string;
  cryptoAssetId: string;
  walletAddress: string;
  label?: string;
}

export interface CreateCryptoTransactionDto {
  financeEntityId: string;
  cryptoWalletReferenceId?: string;
  transactionType: string;
  asset: string;
  network: string;
  quantity: number;
  acquisitionCost?: number;
  fee?: number;
  gasFee?: number;
  transactionCurrency?: string;
  functionalCurrency?: string;
  valuationSource?: string;
  valuationTimestamp?: Date | string;
  realizedGainLoss?: number;
  unrealizedGainLoss?: number;
  txHash?: string;
  importBatchId?: string;
  isInternalTransfer?: boolean;
}

export interface CreateCryptoValuationDto {
  financeEntityId: string;
  cryptoAssetId: string;
  assetSymbol: string;
  quantity: number;
  valuationPrice: number;
  valuationCurrency?: string;
  source: string;
  timestamp?: Date | string;
}

export interface CryptoTransactionSummary {
  totalBuyQuantity: number;
  totalSellQuantity: number;
  totalFees: number;
  realizedGainLoss: number;
  unrealizedGainLoss: number;
  transactionCount: number;
}

@Injectable()
export class CryptoLedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async createCryptoAsset(dto: CreateCryptoAssetDto) {
    const existing = await this.prisma.cryptoAsset.findUnique({
      where: { symbol: dto.symbol.toUpperCase() },
    });

    if (existing) {
      throw new BadRequestException(
        `Crypto asset ${dto.symbol} already exists.`,
      );
    }

    return this.prisma.cryptoAsset.create({
      data: {
        symbol: dto.symbol.toUpperCase(),
        name: dto.name,
        network: dto.network,
        chainId: dto.chainId,
        contractAddress: dto.contractAddress,
        decimals: dto.decimals ?? 18,
        isActive: true,
      },
    });
  }

  async listCryptoAssets() {
    return this.prisma.cryptoAsset.findMany({
      where: { isActive: true },
      orderBy: { symbol: 'asc' },
    });
  }

  async getCryptoAsset(symbol: string) {
    const asset = await this.prisma.cryptoAsset.findUnique({
      where: { symbol: symbol.toUpperCase() },
    });

    if (!asset) {
      throw new NotFoundException('Crypto asset not found.');
    }

    return asset;
  }

  async createWalletReference(dto: CreateCryptoWalletReferenceDto) {
    const asset = await this.prisma.cryptoAsset.findUnique({
      where: { id: dto.cryptoAssetId },
    });

    if (!asset) {
      throw new NotFoundException('Crypto asset not found.');
    }

    const existing = await this.prisma.cryptoWalletReference.findUnique({
      where: { walletAddress: dto.walletAddress },
    });

    if (existing) {
      throw new BadRequestException(
        `Wallet address ${dto.walletAddress} already registered.`,
      );
    }

    return this.prisma.cryptoWalletReference.create({
      data: {
        cryptoAssetId: dto.cryptoAssetId,
        financeEntityId: dto.financeEntityId,
        walletAddress: dto.walletAddress,
        label: dto.label,
        isActive: true,
      },
      include: {
        cryptoAsset: true,
      },
    });
  }

  async listWalletReferences(financeEntityId: string) {
    return this.prisma.cryptoWalletReference.findMany({
      where: { financeEntityId, isActive: true },
      include: {
        cryptoAsset: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createCryptoTransaction(dto: CreateCryptoTransactionDto) {
    const financeEntity = await this.prisma.financeEntity.findUnique({
      where: { id: dto.financeEntityId },
    });

    if (!financeEntity) {
      throw new NotFoundException('Finance entity not found.');
    }

    if (dto.cryptoWalletReferenceId) {
      const walletRef = await this.prisma.cryptoWalletReference.findUnique({
        where: { id: dto.cryptoWalletReferenceId },
      });

      if (!walletRef) {
        throw new NotFoundException('Wallet reference not found.');
      }

      if (walletRef.financeEntityId !== dto.financeEntityId) {
        throw new BadRequestException(
          'Wallet reference belongs to a different finance entity.',
        );
      }
    }

    if (dto.txHash) {
      const existing = await this.prisma.cryptoTransaction.findFirst({
        where: { txHash: dto.txHash },
      });

      if (existing) {
        throw new BadRequestException(
          `Transaction hash ${dto.txHash} already imported.`,
        );
      }
    }

    const totalFee = Number(dto.fee ?? 0) + Number(dto.gasFee ?? 0);

    return this.prisma.cryptoTransaction.create({
      data: {
        cryptoWalletReferenceId: dto.cryptoWalletReferenceId,
        financeEntityId: dto.financeEntityId,
        transactionType: dto.transactionType as any,
        asset: dto.asset.toUpperCase(),
        network: dto.network,
        quantity: dto.quantity,
        acquisitionCost: dto.acquisitionCost,
        fee: dto.fee,
        gasFee: dto.gasFee,
        transactionCurrency: dto.transactionCurrency,
        functionalCurrency: dto.functionalCurrency ?? financeEntity.functionalCurrency,
        valuationSource: dto.valuationSource,
        valuationTimestamp: dto.valuationTimestamp
          ? new Date(dto.valuationTimestamp)
          : null,
        realizedGainLoss: dto.realizedGainLoss,
        unrealizedGainLoss: dto.unrealizedGainLoss,
        txHash: dto.txHash,
        importBatchId: dto.importBatchId,
        isInternalTransfer: dto.isInternalTransfer ?? false,
      },
      include: {
        cryptoWalletReference: {
          include: {
            cryptoAsset: true,
          },
        },
      },
    });
  }

  async listCryptoTransactions(
    financeEntityId: string,
    asset?: string,
    transactionType?: string,
    isInternalTransfer?: boolean,
  ) {
    const where: Record<string, unknown> = { financeEntityId };

    if (asset) {
      where.asset = asset.toUpperCase();
    }

    if (transactionType) {
      where.transactionType = transactionType;
    }

    if (isInternalTransfer !== undefined) {
      where.isInternalTransfer = isInternalTransfer;
    }

    return this.prisma.cryptoTransaction.findMany({
      where,
      include: {
        cryptoWalletReference: {
          include: {
            cryptoAsset: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getCryptoTransaction(id: string) {
    const tx = await this.prisma.cryptoTransaction.findUnique({
      where: { id },
      include: {
        cryptoWalletReference: {
          include: {
            cryptoAsset: true,
          },
        },
      },
    });

    if (!tx) {
      throw new NotFoundException('Crypto transaction not found.');
    }

    return tx;
  }

  async createCryptoValuation(dto: CreateCryptoValuationDto) {
    const asset = await this.prisma.cryptoAsset.findUnique({
      where: { id: dto.cryptoAssetId },
    });

    if (!asset) {
      throw new NotFoundException('Crypto asset not found.');
    }

    const totalValue = dto.quantity * dto.valuationPrice;

    return this.prisma.cryptoValuation.create({
      data: {
        cryptoAssetId: dto.cryptoAssetId,
        financeEntityId: dto.financeEntityId,
        assetSymbol: dto.assetSymbol.toUpperCase(),
        quantity: dto.quantity,
        valuationPrice: dto.valuationPrice,
        valuationCurrency: dto.valuationCurrency ?? 'IDR',
        totalValue,
        source: dto.source,
        timestamp: dto.timestamp ? new Date(dto.timestamp) : new Date(),
      },
    });
  }

  async listCryptoValuations(
    financeEntityId: string,
    assetSymbol?: string,
  ) {
    const where: Record<string, unknown> = { financeEntityId };

    if (assetSymbol) {
      where.assetSymbol = assetSymbol.toUpperCase();
    }

    return this.prisma.cryptoValuation.findMany({
      where,
      orderBy: { timestamp: 'desc' },
    });
  }

  async getCryptoPortfolioSummary(financeEntityId: string) {
    const transactions = await this.prisma.cryptoTransaction.findMany({
      where: { financeEntityId },
      include: {
        cryptoWalletReference: {
          include: {
            cryptoAsset: true,
          },
        },
      },
    });

    const valuations = await this.prisma.cryptoValuation.findMany({
      where: { financeEntityId },
      orderBy: { timestamp: 'desc' },
    });

    const assetBalances = new Map<
      string,
      {
        symbol: string;
        name: string;
        network: string;
        totalQuantity: number;
        totalAcquisitionCost: number;
        totalFees: number;
        realizedGainLoss: number;
        latestValuationPrice?: number;
        latestValuationCurrency?: string;
        latestValuationTimestamp?: Date;
      }
    >();

    for (const tx of transactions) {
      const key = tx.asset;
      const existing = assetBalances.get(key) || {
        symbol: tx.asset,
        name: tx.cryptoWalletReference?.cryptoAsset?.name ?? tx.asset,
        network: tx.network,
        totalQuantity: 0,
        totalAcquisitionCost: 0,
        totalFees: 0,
        realizedGainLoss: 0,
      };

      const qty = Number(tx.quantity);
      const cost = Number(tx.acquisitionCost ?? 0);
      const fee = Number(tx.fee ?? 0) + Number(tx.gasFee ?? 0);

      if (tx.transactionType === 'BUY' || tx.transactionType === 'RECEIVE') {
        existing.totalQuantity += qty;
        existing.totalAcquisitionCost += cost;
      } else if (tx.transactionType === 'SELL' || tx.transactionType === 'SEND') {
        existing.totalQuantity -= qty;
      }

      existing.totalFees += fee;
      existing.realizedGainLoss += Number(tx.realizedGainLoss ?? 0);
      assetBalances.set(key, existing);
    }

    // Add latest valuations
    for (const val of valuations) {
      const existing = assetBalances.get(val.assetSymbol);
      if (existing && !existing.latestValuationPrice) {
        existing.latestValuationPrice = Number(val.valuationPrice);
        existing.latestValuationCurrency = val.valuationCurrency;
        existing.latestValuationTimestamp = val.timestamp;
      }
    }

    const assets = Array.from(assetBalances.values());
    const summary: CryptoTransactionSummary = {
      totalBuyQuantity: assets.reduce(
        (sum, a) => sum + Math.max(0, a.totalQuantity),
        0,
      ),
      totalSellQuantity: assets.reduce(
        (sum, a) => sum + Math.max(0, -a.totalQuantity),
        0,
      ),
      totalFees: assets.reduce((sum, a) => sum + a.totalFees, 0),
      realizedGainLoss: assets.reduce((sum, a) => sum + a.realizedGainLoss, 0),
      unrealizedGainLoss: 0,
      transactionCount: transactions.length,
    };

    return {
      assets,
      summary,
    };
  }

  async getImportBatchStatus(importBatchId: string) {
    const transactions = await this.prisma.cryptoTransaction.findMany({
      where: { importBatchId },
    });

    if (transactions.length === 0) {
      throw new NotFoundException('Import batch not found.');
    }

    return {
      importBatchId,
      transactionCount: transactions.length,
      internalTransfers: (transactions as { isInternalTransfer: boolean }[]).filter(
        (t) => t.isInternalTransfer,
      ).length,
      externalTransactions: (transactions as { isInternalTransfer: boolean }[]).filter(
        (t) => !t.isInternalTransfer,
      ).length,
      transactions,
    };
  }
}
