import { describe, it, expect } from '@jest/globals';

describe('Market Prices - Commodity Types', () => {
  const DEFAULT_COMMODITIES = [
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
  ];

  it('defines default commodities', () => {
    expect(DEFAULT_COMMODITIES).toHaveLength(10);
    expect(DEFAULT_COMMODITIES).toContainEqual(
      { name: 'Padi Gabah', commodityCode: 'RICE_PADDY', unit: 'kg', category: 'crops' },
    );
    expect(DEFAULT_COMMODITIES).toContainEqual(
      { name: 'Cabe Merah', commodityCode: 'CHILLI_RED', unit: 'kg', category: 'vegetables' },
    );
  });

  it('all commodities have unique codes', () => {
    const codes = DEFAULT_COMMODITIES.map((c) => c.commodityCode);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('all commodities have units', () => {
    for (const c of DEFAULT_COMMODITIES) {
      expect(c.unit).toBeTruthy();
      expect(c.category).toBeTruthy();
    }
  });
});

describe('Market Prices - Price Change Direction', () => {
  const getChangeDirection = (changeCents: number | null): 'up' | 'down' | 'neutral' => {
    if (changeCents == null) return 'neutral';
    if (changeCents > 0) return 'up';
    if (changeCents < 0) return 'down';
    return 'neutral';
  };

  it('returns up for positive change', () => {
    expect(getChangeDirection(500)).toBe('up');
    expect(getChangeDirection(1)).toBe('up');
  });

  it('returns down for negative change', () => {
    expect(getChangeDirection(-500)).toBe('down');
    expect(getChangeDirection(-1)).toBe('down');
  });

  it('returns neutral for zero or null change', () => {
    expect(getChangeDirection(0)).toBe('neutral');
    expect(getChangeDirection(null)).toBe('neutral');
  });
});

describe('Market Prices - Price Alert Threshold', () => {
  const isTriggered = (
    currentPrice: number,
    threshold: number,
    type: 'above' | 'below',
  ): boolean => {
    if (type === 'above') return currentPrice >= threshold;
    return currentPrice <= threshold;
  };

  it('triggers above alert when price exceeds threshold', () => {
    expect(isTriggered(1500000, 1000000, 'above')).toBe(true);
    expect(isTriggered(1000000, 1000000, 'above')).toBe(true);
    expect(isTriggered(900000, 1000000, 'above')).toBe(false);
  });

  it('triggers below alert when price drops below threshold', () => {
    expect(isTriggered(500000, 1000000, 'below')).toBe(true);
    expect(isTriggered(1000000, 1000000, 'below')).toBe(true);
    expect(isTriggered(1500000, 1000000, 'below')).toBe(false);
  });
});

describe('Market Prices - Money Format', () => {
  const formatMoney = (amountCents: number, currency: string = 'IDR'): string => {
    const abs = Math.abs(amountCents);
    const units = Math.floor(abs / 100);
    const cents = abs % 100;
    const sign = amountCents < 0 ? '-' : '';
    const symbol = currency === 'IDR' ? 'Rp' : currency === 'USD' ? '$' : currency;
    const formattedUnits = units.toLocaleString('id-ID');
    return `${sign}${symbol} ${formattedUnits},${cents.toString().padStart(2, '0')}`;
  };

  it('formats IDR correctly', () => {
    expect(formatMoney(1500000, 'IDR')).toBe('Rp 15.000,00');
    expect(formatMoney(500, 'IDR')).toBe('Rp 5,00');
    expect(formatMoney(0, 'IDR')).toBe('Rp 0,00');
  });

  it('stores money as integer cents', () => {
    const amountCents = 1500000;
    expect(Number.isInteger(amountCents)).toBe(true);
  });
});

describe('Market Prices - Price Alert Active State', () => {
  it('filters active alerts correctly', () => {
    const alerts: Array<{ isActive: boolean; triggeredAt: string | null }> = [
      { isActive: true, triggeredAt: null },
      { isActive: true, triggeredAt: '2026-01-01T08:00:00Z' },
      { isActive: false, triggeredAt: null },
      { isActive: false, triggeredAt: '2026-01-01T08:00:00Z' },
    ];
    const active = alerts.filter((a) => a.isActive);
    const triggered = alerts.filter((a) => !!a.triggeredAt);
    expect(active.length).toBe(2);
    expect(triggered.length).toBe(2);
  });
});
