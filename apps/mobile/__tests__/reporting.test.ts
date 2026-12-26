import { describe, it, expect } from '@jest/globals';

describe('Module 10 - Profit Calculation', () => {
  it('calculates net profit correctly', () => {
    const incomeCents = 150000000;
    const expenseCents = 85000000;
    const netProfitCents = incomeCents - expenseCents;
    expect(netProfitCents).toBe(65000000);
  });

  it('handles zero income', () => {
    const incomeCents = 0;
    const expenseCents = 5000000;
    const netProfitCents = incomeCents - expenseCents;
    expect(netProfitCents).toBe(-5000000);
  });

  it('handles zero expenses', () => {
    const incomeCents = 10000000;
    const expenseCents = 0;
    const netProfitCents = incomeCents - expenseCents;
    expect(netProfitCents).toBe(10000000);
  });
});

describe('Module 10 - Transaction Aggregation', () => {
  it('aggregates income transactions correctly', () => {
    const transactions: Array<{ type: string; amountCents: number }> = [
      { type: 'income', amountCents: 10000000 },
      { type: 'income', amountCents: 25000000 },
      { type: 'expense', amountCents: 5000000 },
      { type: 'income', amountCents: 15000000 },
    ];
    const totalIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amountCents, 0);
    expect(totalIncome).toBe(50000000);
  });

  it('aggregates expense transactions correctly', () => {
    const transactions: Array<{ type: string; amountCents: number }> = [
      { type: 'income', amountCents: 10000000 },
      { type: 'expense', amountCents: 5000000 },
      { type: 'expense', amountCents: 3000000 },
      { type: 'expense', amountCents: 2000000 },
    ];
    const totalExpense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amountCents, 0);
    expect(totalExpense).toBe(10000000);
  });
});

describe('Module 10 - Export Report Types', () => {
  const VALID_EXPORT_TYPES: Array<'transaksi' | 'panen' | 'peralatan' | 'keuangan'> = [
    'transaksi',
    'panen',
    'peralatan',
    'keuangan',
  ];

  it('defines all valid export types', () => {
    expect(VALID_EXPORT_TYPES).toHaveLength(4);
    expect(VALID_EXPORT_TYPES).toContain('transaksi');
    expect(VALID_EXPORT_TYPES).toContain('panen');
    expect(VALID_EXPORT_TYPES).toContain('peralatan');
    expect(VALID_EXPORT_TYPES).toContain('keuangan');
  });

  it('maps export type to Indonesian label', () => {
    const labels: Record<string, string> = {
      transaksi: 'Transaksi Keuangan',
      panen: 'Data Panen',
      peralatan: 'Peralatan & Aset',
      keuangan: 'Laporan Keuangan',
    };
    expect(labels['transaksi']).toBe('Transaksi Keuangan');
    expect(labels['panen']).toBe('Data Panen');
  });
});

describe('Module 10 - Available Reports', () => {
  const AVAILABLE_REPORTS = [
    { name: 'Laporan Keuangan Bulanan', description: 'Pemasukan, pengeluaran, laba bersih' },
    { name: 'Laporan Produksi Panen', description: 'Jumlah panen, kualitas, luas lahan' },
    { name: 'Laporan Penggunaan Peralatan', description: 'Jam mesin, biaya perawatan, efisiensi' },
  ];

  it('defines all available reports', () => {
    expect(AVAILABLE_REPORTS).toHaveLength(3);
    expect(AVAILABLE_REPORTS).toContainEqual({
      name: 'Laporan Keuangan Bulanan',
      description: 'Pemasukan, pengeluaran, laba bersih',
    });
    expect(AVAILABLE_REPORTS).toContainEqual({
      name: 'Laporan Produksi Panen',
      description: 'Jumlah panen, kualitas, luas lahan',
    });
  });

  it('all reports have descriptions', () => {
    for (const report of AVAILABLE_REPORTS) {
      expect(report.description.length).toBeGreaterThan(0);
    }
  });
});

describe('Module 10 - Money Format for Analytics', () => {
  const formatMoney = (amountCents: number, currency: string = 'IDR'): string => {
    const abs = Math.abs(amountCents);
    const units = Math.floor(abs / 100);
    const cents = abs % 100;
    const sign = amountCents < 0 ? '-' : '';
    const symbol = currency === 'IDR' ? 'Rp' : currency === 'USD' ? '$' : currency;
    const formattedUnits = units.toLocaleString('id-ID');
    return `${sign}${symbol} ${formattedUnits},${cents.toString().padStart(2, '0')}`;
  };

  it('formats large profit correctly', () => {
    expect(formatMoney(65000000, 'IDR')).toBe('Rp 650.000,00');
    expect(formatMoney(-5000000, 'IDR')).toBe('-Rp 50.000,00');
    expect(formatMoney(0, 'IDR')).toBe('Rp 0,00');
  });
});
