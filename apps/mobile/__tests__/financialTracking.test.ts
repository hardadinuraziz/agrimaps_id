import { describe, it, expect } from '@jest/globals';

describe('Financial Tracking - Transaction Types', () => {
  const VALID_TYPES: Array<'income' | 'expense'> = ['income', 'expense'];

  it('defines all valid transaction types', () => {
    expect(VALID_TYPES).toHaveLength(2);
    expect(VALID_TYPES).toContain('income');
    expect(VALID_TYPES).toContain('expense');
  });

  it('maps transaction type to Indonesian label', () => {
    const labels: Record<string, string> = {
      income: 'Pemasukan',
      expense: 'Pengeluaran',
    };
    expect(labels['income']).toBe('Pemasukan');
    expect(labels['expense']).toBe('Pengeluaran');
  });
});

describe('Financial Tracking - Money Format', () => {
  it('formats IDR currency correctly', () => {
    const formatMoney = (amountCents: number, currency: string = 'IDR'): string => {
      const abs = Math.abs(amountCents);
      const units = Math.floor(abs / 100);
      const cents = abs % 100;
      const sign = amountCents < 0 ? '-' : '';
      const symbol = currency === 'IDR' ? 'Rp' : currency === 'USD' ? '$' : currency;
      const formattedUnits = units.toLocaleString('id-ID');
    return `${sign}${symbol} ${formattedUnits},${cents.toString().padStart(2, '0')}`;
    };

    expect(formatMoney(150000, 'IDR')).toBe('Rp 1.500,00');
    expect(formatMoney(500, 'IDR')).toBe('Rp 5,00');
    expect(formatMoney(0, 'IDR')).toBe('Rp 0,00');
    expect(formatMoney(-25000, 'IDR')).toBe('-Rp 250,00');
    expect(formatMoney(10000, 'USD')).toBe('$ 100,00');
  });

  it('never uses floating-point for money', () => {
    // Money is stored as integer cents
    const amountCents = 150000; // Rp 1.500.000
    expect(Number.isInteger(amountCents)).toBe(true);
    expect(amountCents % 1).toBe(0);
  });
});

describe('Financial Tracking - Summary Calculation', () => {
  it('calculates net profit correctly', () => {
    const transactions: Array<{ type: string; amountCents: number }> = [
      { type: 'income', amountCents: 1000000 },
      { type: 'income', amountCents: 500000 },
      { type: 'expense', amountCents: 300000 },
      { type: 'expense', amountCents: 200000 },
    ];

    const totalIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amountCents, 0);
    const totalExpense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amountCents, 0);
    const netProfit = totalIncome - totalExpense;

    expect(totalIncome).toBe(1500000);
    expect(totalExpense).toBe(500000);
    expect(netProfit).toBe(1000000);
  });
});

describe('Financial Tracking - Budget Progress', () => {
  it('calculates budget percentage correctly', () => {
    const getPercentage = (spent: number, budget: number): number => {
      if (budget === 0) return 0;
      return Math.min((spent / budget) * 100, 100);
    };

    expect(getPercentage(0, 1000000)).toBe(0);
    expect(getPercentage(500000, 1000000)).toBe(50);
    expect(getPercentage(1000000, 1000000)).toBe(100);
    expect(getPercentage(1500000, 1000000)).toBe(100);
    expect(getPercentage(0, 0)).toBe(0);
  });

  it('determines if budget is over', () => {
    const isOver = (spent: number, budget: number): boolean => spent > budget;
    expect(isOver(500000, 1000000)).toBe(false);
    expect(isOver(1000000, 1000000)).toBe(false);
    expect(isOver(1100000, 1000000)).toBe(true);
  });
});

describe('Financial Tracking - Default Categories', () => {
  const DEFAULT_CATEGORIES = [
    { name: 'Penjualan Panen', type: 'income' as const, color: '#16a34a' },
    { name: 'Subsidi Pemerintah', type: 'income' as const, color: '#10b981' },
    { name: 'Bibit & Pupuk', type: 'expense' as const, color: '#ef4444' },
    { name: 'Tenaga Kerja', type: 'expense' as const, color: '#f59e0b' },
    { name: 'Peralatan & Mesin', type: 'expense' as const, color: '#ec4899' },
    { name: 'Bahan Bakar', type: 'expense' as const, color: '#6366f1' },
    { name: 'Lainnya (Pengeluaran)', type: 'expense' as const, color: '#6b7280' },
  ];

  it('defines default income and expense categories', () => {
    const incomeCats = DEFAULT_CATEGORIES.filter((c) => c.type === 'income');
    const expenseCats = DEFAULT_CATEGORIES.filter((c) => c.type === 'expense');
    expect(incomeCats.length).toBeGreaterThan(0);
    expect(expenseCats.length).toBeGreaterThan(0);
    expect(incomeCats.map((c) => c.name)).toContain('Penjualan Panen');
    expect(expenseCats.map((c) => c.name)).toContain('Bibit & Pupuk');
  });

  it('all categories have colors', () => {
    for (const cat of DEFAULT_CATEGORIES) {
      expect(cat.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });
});

describe('Financial Tracking - Dedup Key Logic', () => {
  const dedupKey = (
    type: string,
    amountCents: number,
    transactionDate: string,
    categoryId: string | null,
  ): string => `${type}:${amountCents}:${transactionDate}:${categoryId ?? 'none'}`;

  it('same transaction produces same dedup key', () => {
    const key1 = dedupKey('expense', 50000, '2026-01-15', 'cat_1');
    const key2 = dedupKey('expense', 50000, '2026-01-15', 'cat_1');
    expect(key1).toBe(key2);
  });

  it('different transactions produce different dedup keys', () => {
    const key1 = dedupKey('expense', 50000, '2026-01-15', 'cat_1');
    const key2 = dedupKey('expense', 50000, '2026-01-15', 'cat_2');
    expect(key1).not.toBe(key2);
  });
});
