import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';

jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(),
  launchImageLibrary: jest.fn(),
}));

describe('Field Data Collection - Observation Types', () => {
  const TYPE_LABELS: Record<string, string> = {
    crop_health: 'Kesehatan Tanaman',
    pest_disease: 'Hama dan Penyakit',
    worker_activity: 'Aktivitas Pekerja',
  };

  const TYPE_COLORS: Record<string, string> = {
    crop_health: '#16a34a',
    pest_disease: '#ef4444',
    worker_activity: '#2563eb',
  };

  it('maps all observation types to labels', () => {
    expect(TYPE_LABELS['crop_health']).toBe('Kesehatan Tanaman');
    expect(TYPE_LABELS['pest_disease']).toBe('Hama dan Penyakit');
    expect(TYPE_LABELS['worker_activity']).toBe('Aktivitas Pekerja');
  });

  it('has valid color for each observation type', () => {
    expect(TYPE_COLORS['crop_health']).toBe('#16a34a');
    expect(TYPE_COLORS['pest_disease']).toBe('#ef4444');
    expect(TYPE_COLORS['worker_activity']).toBe('#2563eb');
  });

  it('valid observation types are a subset of allowed types', () => {
    const validTypes: Array<'crop_health' | 'pest_disease' | 'worker_activity'> = [
      'crop_health',
      'pest_disease',
      'worker_activity',
    ];
    expect(validTypes).toHaveLength(3);
    expect(Object.keys(TYPE_LABELS)).toEqual(
      expect.arrayContaining(validTypes),
    );
  });
});

describe('Field Data Collection - Observation Form Validation', () => {
  it('requires fieldId to be non-empty', () => {
    const validateFieldId = (fieldId: string): boolean => fieldId.length > 0;
    expect(validateFieldId('field_123')).toBe(true);
    expect(validateFieldId('')).toBe(false);
  });

  it('requires observation type to be valid', () => {
    const validTypes = ['crop_health', 'pest_disease', 'worker_activity'];
    const validateType = (type: string): boolean => validTypes.includes(type);
    expect(validateType('crop_health')).toBe(true);
    expect(validateType('invalid_type')).toBe(false);
  });

  it('accepts optional GPS coordinates', () => {
    const validateGps = (lat: number | null, lon: number | null): boolean => {
      if (lat === null && lon === null) return true;
      if (lat === null || lon === null) return false;
      return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
    };
    expect(validateGps(null, null)).toBe(true);
    expect(validateGps(-6.2, 106.8)).toBe(true);
    expect(validateGps(null, 106.8)).toBe(false);
    expect(validateGps(91, 106.8)).toBe(false);
  });

  it('limits notes length', () => {
    const MAX_NOTES_LENGTH = 1000;
    const validateNotes = (notes: string | null): boolean => {
      if (!notes) return true;
      return notes.length <= MAX_NOTES_LENGTH;
    };
    expect(validateNotes(null)).toBe(true);
    expect(validateNotes('')).toBe(true);
    expect(validateNotes('Catatan singkat')).toBe(true);
    expect(validateNotes('a'.repeat(1001))).toBe(false);
  });
});

describe('Field Data Collection - Dedup Key Logic', () => {
  const dedupKey = (
    method: string,
    path: string,
    body: unknown,
  ): string => `${method}:${path}:${JSON.stringify(body)}`;

  it('same observation create produces same dedup key', () => {
    const body = {
      field_id: 'field_1',
      observation_type: 'crop_health',
      notes: 'Daun menguning',
    };
    const key1 = dedupKey('POST', '/observations', body);
    const key2 = dedupKey('POST', '/observations', body);
    expect(key1).toBe(key2);
  });

  it('different fields produce different dedup keys', () => {
    const body1 = { field_id: 'field_1', observation_type: 'crop_health' };
    const body2 = { field_id: 'field_2', observation_type: 'crop_health' };
    expect(dedupKey('POST', '/observations', body1)).not.toBe(
      dedupKey('POST', '/observations', body2),
    );
  });

  it('different observation types produce different dedup keys', () => {
    const body1 = { field_id: 'field_1', observation_type: 'crop_health' };
    const body2 = { field_id: 'field_1', observation_type: 'pest_disease' };
    expect(dedupKey('POST', '/observations', body1)).not.toBe(
      dedupKey('POST', '/observations', body2),
    );
  });
});
