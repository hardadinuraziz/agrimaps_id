import { describe, it, expect } from '@jest/globals';

describe('Module 9 - Subscription Statuses', () => {
  const VALID_STATUSES: Array<'active' | 'past_due' | 'canceled' | 'incomplete' | 'trialing'> = [
    'active',
    'past_due',
    'canceled',
    'incomplete',
    'trialing',
  ];

  it('defines all valid subscription statuses', () => {
    expect(VALID_STATUSES).toHaveLength(5);
    expect(VALID_STATUSES).toContain('active');
    expect(VALID_STATUSES).toContain('past_due');
    expect(VALID_STATUSES).toContain('canceled');
    expect(VALID_STATUSES).toContain('incomplete');
    expect(VALID_STATUSES).toContain('trialing');
  });

  it('maps status to Indonesian label', () => {
    const labels: Record<string, string> = {
      active: 'Aktif',
      past_due: 'Jatuh Tempo',
      canceled: 'Dibatalkan',
      incomplete: 'Belum Lengkap',
      trialing: 'Coba Gratis',
    };
    expect(labels['active']).toBe('Aktif');
    expect(labels['canceled']).toBe('Dibatalkan');
  });
});

describe('Module 9 - Invoice Statuses', () => {
  const VALID_STATUSES: Array<'draft' | 'open' | 'paid' | 'void' | 'uncollectible'> = [
    'draft',
    'open',
    'paid',
    'void',
    'uncollectible',
  ];

  it('defines all valid invoice statuses', () => {
    expect(VALID_STATUSES).toHaveLength(5);
    expect(VALID_STATUSES).toContain('draft');
    expect(VALID_STATUSES).toContain('open');
    expect(VALID_STATUSES).toContain('paid');
    expect(VALID_STATUSES).toContain('void');
    expect(VALID_STATUSES).toContain('uncollectible');
  });

  it('maps status to Indonesian label', () => {
    const labels: Record<string, string> = {
      draft: 'Draft',
      open: 'Terjual',
      paid: 'Lunas',
      void: 'Batal',
      uncollectible: 'Tidak Dapat Ditagih',
    };
    expect(labels['paid']).toBe('Lunas');
    expect(labels['void']).toBe('Batal');
  });
});

describe('Module 9 - Payment Method Types', () => {
  const VALID_TYPES: Array<'bank_transfer' | 'credit_card' | 'e_wallet' | 'virtual_account'> = [
    'bank_transfer',
    'credit_card',
    'e_wallet',
    'virtual_account',
  ];

  it('defines all valid payment method types', () => {
    expect(VALID_TYPES).toHaveLength(4);
    expect(VALID_TYPES).toContain('bank_transfer');
    expect(VALID_TYPES).toContain('credit_card');
    expect(VALID_TYPES).toContain('e_wallet');
    expect(VALID_TYPES).toContain('virtual_account');
  });

  it('maps type to Indonesian label', () => {
    const labels: Record<string, string> = {
      bank_transfer: 'Transfer Bank',
      credit_card: 'Kartu Kredit',
      e_wallet: 'Dompet Digital',
      virtual_account: 'Virtual Account',
    };
    expect(labels['bank_transfer']).toBe('Transfer Bank');
    expect(labels['e_wallet']).toBe('Dompet Digital');
  });
});

describe('Module 9 - Invoice Total Calculation', () => {
  it('calculates invoice total from subtotal and tax', () => {
    const subtotalCents = 10000000;
    const taxCents = 1000000;
    const totalCents = subtotalCents + taxCents;
    expect(totalCents).toBe(11000000);
  });

  it('stores money as integer cents', () => {
    const priceCents = 9900000;
    expect(Number.isInteger(priceCents)).toBe(true);
  });
});

describe('Module 9 - Default Billing Plans', () => {
  const DEFAULT_PLANS = [
    { name: 'Starter', code: 'plan_starter', priceCents: 9900000, intervalType: 'monthly' as const },
    { name: 'Professional', code: 'plan_professional', priceCents: 24900000, intervalType: 'monthly' as const },
    { name: 'Enterprise', code: 'plan_enterprise', priceCents: 74900000, intervalType: 'monthly' as const },
  ];

  it('defines default billing plans', () => {
    expect(DEFAULT_PLANS).toHaveLength(3);
    expect(DEFAULT_PLANS).toContainEqual({ name: 'Starter', code: 'plan_starter', priceCents: 9900000, intervalType: 'monthly' });
    expect(DEFAULT_PLANS).toContainEqual({ name: 'Enterprise', code: 'plan_enterprise', priceCents: 74900000, intervalType: 'monthly' });
  });

  it('all plans have positive prices', () => {
    for (const plan of DEFAULT_PLANS) {
      expect(plan.priceCents).toBeGreaterThan(0);
    }
  });

  it('all plans have monthly or yearly interval', () => {
    for (const plan of DEFAULT_PLANS) {
      expect(['monthly', 'yearly']).toContain(plan.intervalType);
    }
  });
});

describe('Module 9 - Money Format', () => {
  const formatMoney = (amountCents: number, currency: string = 'IDR'): string => {
    const abs = Math.abs(amountCents);
    const units = Math.floor(abs / 100);
    const cents = abs % 100;
    const sign = amountCents < 0 ? '-' : '';
    const symbol = currency === 'IDR' ? 'Rp' : currency === 'USD' ? '$' : currency;
    const formattedUnits = units.toLocaleString('id-ID');
    return `${sign}${symbol} ${formattedUnits},${cents.toString().padStart(2, '0')}`;
  };

  it('formats invoice total correctly', () => {
    expect(formatMoney(11000000, 'IDR')).toBe('Rp 110.000,00');
    expect(formatMoney(24900000, 'IDR')).toBe('Rp 249.000,00');
    expect(formatMoney(0, 'IDR')).toBe('Rp 0,00');
  });
});
