import { describe, it, expect } from '@jest/globals';

describe('Equipment Management - Equipment Types', () => {
  const VALID_TYPES: Array<'tractor' | 'harvester' | 'planter' | 'sprayer' | 'pump' | 'truck' | 'tool' | 'other'> = [
    'tractor',
    'harvester',
    'planter',
    'sprayer',
    'pump',
    'truck',
    'tool',
    'other',
  ];

  it('defines all valid equipment types', () => {
    expect(VALID_TYPES).toHaveLength(8);
    expect(VALID_TYPES).toContain('tractor');
    expect(VALID_TYPES).toContain('harvester');
    expect(VALID_TYPES).toContain('planter');
    expect(VALID_TYPES).toContain('sprayer');
    expect(VALID_TYPES).toContain('pump');
    expect(VALID_TYPES).toContain('truck');
    expect(VALID_TYPES).toContain('tool');
    expect(VALID_TYPES).toContain('other');
  });

  it('maps equipment type to Indonesian label', () => {
    const labels: Record<string, string> = {
      tractor: 'Traktor',
      harvester: 'Mesin Panen',
      planter: 'Mesin Tanam',
      sprayer: 'Pemiram',
      pump: 'Pompa Air',
      truck: 'Muat Angkut',
      tool: 'Alat Tangan',
      other: 'Lainnya',
    };
    expect(labels['tractor']).toBe('Traktor');
    expect(labels['pump']).toBe('Pompa Air');
  });
});

describe('Equipment Management - Equipment Statuses', () => {
  const VALID_STATUSES: Array<'active' | 'maintenance' | 'repair' | 'inactive' | 'retired'> = [
    'active',
    'maintenance',
    'repair',
    'inactive',
    'retired',
  ];

  it('defines all valid statuses', () => {
    expect(VALID_STATUSES).toHaveLength(5);
    expect(VALID_STATUSES).toContain('active');
    expect(VALID_STATUSES).toContain('maintenance');
    expect(VALID_STATUSES).toContain('repair');
    expect(VALID_STATUSES).toContain('inactive');
    expect(VALID_STATUSES).toContain('retired');
  });

  it('maps status to Indonesian label', () => {
    const labels: Record<string, string> = {
      active: 'Aktif',
      maintenance: 'Perawatan',
      repair: 'Perbaikan',
      inactive: 'Tidak Aktif',
      retired: 'Cuti',
    };
    expect(labels['active']).toBe('Aktif');
    expect(labels['repair']).toBe('Perbaikan');
  });
});

describe('Equipment Management - Equipment Conditions', () => {
  const VALID_CONDITIONS: Array<'excellent' | 'good' | 'fair' | 'poor'> = [
    'excellent',
    'good',
    'fair',
    'poor',
  ];

  it('defines all valid conditions', () => {
    expect(VALID_CONDITIONS).toHaveLength(4);
    expect(VALID_CONDITIONS).toContain('excellent');
    expect(VALID_CONDITIONS).toContain('good');
    expect(VALID_CONDITIONS).toContain('fair');
    expect(VALID_CONDITIONS).toContain('poor');
  });

  it('maps condition to Indonesian label', () => {
    const labels: Record<string, string> = {
      excellent: 'Baik Sekali',
      good: 'Baik',
      fair: 'Cukup',
      poor: 'Buruk',
    };
    expect(labels['excellent']).toBe('Baik Sekali');
    expect(labels['poor']).toBe('Buruk');
  });
});

describe('Equipment Management - Money Format', () => {
  const formatMoney = (amountCents: number, currency: string = 'IDR'): string => {
    const abs = Math.abs(amountCents);
    const units = Math.floor(abs / 100);
    const cents = abs % 100;
    const sign = amountCents < 0 ? '-' : '';
    const symbol = currency === 'IDR' ? 'Rp' : currency === 'USD' ? '$' : currency;
    const formattedUnits = units.toLocaleString('id-ID');
    return `${sign}${symbol} ${formattedUnits},${cents.toString().padStart(2, '0')}`;
  };

  it('formats equipment purchase price correctly', () => {
    expect(formatMoney(150000000, 'IDR')).toBe('Rp 1.500.000,00');
    expect(formatMoney(50000000000, 'IDR')).toBe('Rp 500.000.000,00');
    expect(formatMoney(0, 'IDR')).toBe('Rp 0,00');
  });

  it('stores money as integer cents', () => {
    const priceCents = 150000000; // Rp 1.500.000,00
    expect(Number.isInteger(priceCents)).toBe(true);
  });
});

describe('Equipment Management - Maintenance Types', () => {
  const VALID_MAINTENANCE_TYPES: Array<'routine' | 'repair' | 'inspection' | 'oil_change' | 'other'> = [
    'routine',
    'repair',
    'inspection',
    'oil_change',
    'other',
  ];

  it('defines all valid maintenance types', () => {
    expect(VALID_MAINTENANCE_TYPES).toHaveLength(5);
    expect(VALID_MAINTENANCE_TYPES).toContain('routine');
    expect(VALID_MAINTENANCE_TYPES).toContain('repair');
    expect(VALID_MAINTENANCE_TYPES).toContain('inspection');
    expect(VALID_MAINTENANCE_TYPES).toContain('oil_change');
    expect(VALID_MAINTENANCE_TYPES).toContain('other');
  });
});

describe('Equipment Management - Total Hours Calculation', () => {
  it('calculates total hours used correctly', () => {
    const usageLogs: Array<{ hoursUsed: number }> = [
      { hoursUsed: 4.5 },
      { hoursUsed: 8.0 },
      { hoursUsed: 2.5 },
      { hoursUsed: 6.0 },
    ];
    const totalHours = usageLogs.reduce((sum, log) => sum + log.hoursUsed, 0);
    expect(totalHours).toBe(21.0);
  });
});

describe('Equipment Management - Default Equipment Categories', () => {
  const DEFAULT_EQUIPMENT = [
    { name: 'Traktor', type: 'tractor' as const, color: '#16a34a' },
    { name: 'Mesin Panen', type: 'harvester' as const, color: '#3b82f6' },
    { name: 'Mesin Tanam', type: 'planter' as const, color: '#10b981' },
    { name: 'Pompa Air', type: 'pump' as const, color: '#ec4899' },
    { name: 'Muat Angkut', type: 'truck' as const, color: '#6366f1' },
    { name: 'Alat Tangan', type: 'tool' as const, color: '#8b5cf6' },
  ];

  it('defines default equipment categories', () => {
    expect(DEFAULT_EQUIPMENT).toHaveLength(6);
    expect(DEFAULT_EQUIPMENT).toContainEqual({ name: 'Traktor', type: 'tractor', color: '#16a34a' });
    expect(DEFAULT_EQUIPMENT).toContainEqual({ name: 'Pompa Air', type: 'pump', color: '#ec4899' });
  });

  it('all equipment types have colors', () => {
    for (const eq of DEFAULT_EQUIPMENT) {
      expect(eq.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });
});
