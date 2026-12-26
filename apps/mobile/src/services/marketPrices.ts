import {
  marketCommodityRepository,
  marketPriceRepository,
  priceAlertRepository,
} from './repositories';
import type {
  MarketCommodity,
  MarketPrice,
  PriceAlert,
  MarketPriceListItem,
  MarketPriceFormInput,
  PriceAlertFormInput,
} from '../types/offline';
import { formatMoney } from './finance';

export { formatMoney };

/**
 * Seeds default commodities for an organization if none exist.
 */
export async function seedDefaultCommodities(
  organizationId: string,
): Promise<void> {
  const existing = await marketCommodityRepository.getAll(organizationId);
  if (existing.length > 0) return;

  for (const commodity of [
    { name: 'Padi Gabah', commodityCode: 'RICE_PADDY', unit: 'kg', category: 'crops' },
    { name: 'Jagung', commodityCode: 'CORN', unit: 'kg', category: 'crops' },
    { name: 'Kedelai', commodityCode: 'SOYBEAN', unit: 'kg', category: 'crops' },
    { name: 'Kopi Arabica', commodityCode: 'COFFEE_ARABICA', unit: 'kg', category: 'crops' },
    { name: 'Kopi Robusta', commodityCode: 'COFFEE_ROBUSTA', unit: 'kg', category: 'crops' },
    { name: 'Kakao', commodityCode: 'COCOA', unit: 'kg', category: 'crops' },
    { name: 'Karet', commodityCode: 'RUBBER', unit: 'kg', category: 'crops' },
    { name: 'Kelapa Sawit', commodityCode: 'PALM_OIL', unit: 'kg', category: 'crops' },
    { name: 'Cabe Merah', commodityCode: 'CHILLI_RED', unit: 'kg', category: 'vegetables' },
    { name: 'Bawang Merah', commodityCode: 'SHALLOT', unit: 'kg', category: 'vegetables' },
  ]) {
    await marketCommodityRepository.create({
      name: commodity.name,
      commodityCode: commodity.commodityCode,
      unit: commodity.unit,
      category: commodity.category,
      isActive: true,
      organizationId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deletedAt: null,
    });
  }
}

/**
 * Gets all commodities for an organization.
 */
export async function getMarketCommodities(
  organizationId: string,
): Promise<MarketCommodity[]> {
  return marketCommodityRepository.getAll(organizationId);
}

/**
 * Creates a new market commodity.
 */
export async function createMarketCommodity(
  commodity: Omit<MarketCommodity, 'id' | 'syncStatus' | 'syncVersion'>,
): Promise<string> {
  return marketCommodityRepository.create(commodity);
}

/**
 * Gets all market prices for an organization, joined with commodity info.
 */
export async function getMarketPrices(
  organizationId: string,
): Promise<MarketPrice[]> {
  return marketPriceRepository.getAll(organizationId);
}

/**
 * Gets the latest price for a commodity.
 */
export async function getLatestPrice(
  commodityId: string,
  organizationId: string,
): Promise<MarketPrice | null> {
  return marketPriceRepository.getLatestByCommodity(commodityId, organizationId);
}

/**
 * Creates a new market price record.
 */
export async function createMarketPrice(
  input: MarketPriceFormInput,
  organizationId: string,
): Promise<string> {
  return marketPriceRepository.create(input, organizationId);
}

/**
 * Gets price history for a commodity.
 */
export async function getPriceHistory(
  commodityId: string,
  organizationId: string,
  limit = 30,
): Promise<MarketPrice[]> {
  return marketPriceRepository.getPriceHistory(commodityId, organizationId, limit);
}

/**
 * Gets market prices as list items with change direction.
 */
export async function getMarketPriceListItems(
  organizationId: string,
): Promise<MarketPriceListItem[]> {
  const prices = await marketPriceRepository.getAll(organizationId);
  const commodities = await marketCommodityRepository.getAll(organizationId);
  const commodityMap = new Map<string, MarketCommodity>();
  for (const c of commodities) {
    commodityMap.set(c.id, c);
  }

  return prices.map((p) => {
    const commodity = commodityMap.get(p.commodityId);
    const changeDirection: 'up' | 'down' | 'neutral' =
      p.changeCents ?? 0 > 0 ? 'up' : p.changeCents ?? 0 < 0 ? 'down' : 'neutral';
    return {
      id: p.id,
      commodityName: commodity?.name ?? p.commodityName ?? 'Tidak diketahui',
      commodityCode: commodity?.commodityCode ?? p.commodityCode ?? '-',
      unit: commodity?.unit ?? 'kg',
      priceCents: p.priceCents,
      currency: p.currency,
      priceDate: p.priceDate,
      changeCents: p.changeCents,
      changePercent: p.changePercent,
      changeDirection,
      syncStatus: p.syncStatus,
    };
  });
}

/**
 * Gets all price alerts for an organization.
 */
export async function getPriceAlerts(
  organizationId: string,
): Promise<PriceAlert[]> {
  return priceAlertRepository.getAll(organizationId);
}

/**
 * Gets active price alerts for a specific commodity.
 */
export async function getActivePriceAlerts(
  commodityId: string,
  organizationId: string,
): Promise<PriceAlert[]> {
  return priceAlertRepository.getActiveByCommodity(commodityId, organizationId);
}

/**
 * Creates a new price alert.
 */
export async function createPriceAlert(
  input: PriceAlertFormInput,
  organizationId: string,
  userId: string,
): Promise<string> {
  return priceAlertRepository.create(input, organizationId, userId);
}

/**
 * Toggles a price alert active/inactive.
 */
export async function togglePriceAlert(id: string, isActive: boolean): Promise<void> {
  await priceAlertRepository.toggleActive(id, isActive);
}

/**
 * Deletes a price alert.
 */
export async function deletePriceAlert(id: string): Promise<void> {
  await priceAlertRepository.softDelete(id);
}

/**
 * Marks a price alert as triggered.
 */
export async function markPriceAlertTriggered(id: string): Promise<void> {
  await priceAlertRepository.markTriggered(id);
}

/**
 * Checks which price alerts should be triggered based on current prices.
 * Returns alerts that are triggered.
 */
export async function checkPriceAlerts(
  organizationId: string,
): Promise<PriceAlert[]> {
  const alerts = await priceAlertRepository.getAll(organizationId);
  const triggered: PriceAlert[] = [];

  for (const alert of alerts) {
    if (!alert.isActive) continue;
    const latestPrice = await marketPriceRepository.getLatestByCommodity(
      alert.commodityId,
      organizationId,
    );
    if (!latestPrice) continue;

    let isTriggered = false;
    if (alert.thresholdType === 'above' && latestPrice.priceCents >= alert.thresholdCents) {
      isTriggered = true;
    } else if (
      alert.thresholdType === 'below' &&
      latestPrice.priceCents <= alert.thresholdCents
    ) {
      isTriggered = true;
    }

    if (isTriggered && !alert.triggeredAt) {
      await priceAlertRepository.markTriggered(alert.id);
      triggered.push({ ...alert, triggeredAt: new Date().toISOString() });
    }
  }

  return triggered;
}

/**
 * Marks a commodity as synced with the server.
 */
export async function markCommoditySynced(id: string, version: number): Promise<void> {
  await marketCommodityRepository.markSynced(id, version);
}

/**
 * Marks a price as synced with the server.
 */
export async function markPriceSynced(id: string, version: number): Promise<void> {
  await marketPriceRepository.markSynced(id, version);
}

/**
 * Marks an alert as synced with the server.
 */
export async function markAlertSynced(id: string, version: number): Promise<void> {
  await priceAlertRepository.markSynced(id, version);
}
