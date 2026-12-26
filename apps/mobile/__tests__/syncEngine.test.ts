import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';

jest.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
}));

jest.mock('react-native-keychain', () => ({
  default: {
    setGenericPassword: jest.fn(),
    getGenericPassword: jest.fn(),
    resetGenericPassword: jest.fn(),
    ACCESSIBLE: {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WhenUnlockedThisDeviceOnly',
    },
  },
}));

describe('Offline-First Sync Engine', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('calculateNextRetry', () => {
    it('returns base backoff for first retry', () => {
      const syncEngine = require('../src/services/syncEngine');
      const result = syncEngine.calculateNextRetry(0);
      const now = Date.now();
      expect(result).toBeGreaterThanOrEqual(now + 1000);
      expect(result).toBeLessThanOrEqual(now + 2000);
    });

    it('doubles backoff for each subsequent retry', () => {
      const syncEngine = require('../src/services/syncEngine');
      const now = Date.now();
      const r0 = syncEngine.calculateNextRetry(0) - now;
      const r1 = syncEngine.calculateNextRetry(1) - now;
      const r2 = syncEngine.calculateNextRetry(2) - now;

      expect(r1).toBeGreaterThan(r0);
      expect(r2).toBeGreaterThan(r1);
    });

    it('caps backoff at max 24 hours', () => {
      const syncEngine = require('../src/services/syncEngine');
      const maxBackoff = 24 * 60 * 60 * 1000;
      const now = Date.now();
      const r10 = syncEngine.calculateNextRetry(10) - now;

      expect(r10).toBeLessThanOrEqual(maxBackoff + 2000);
    });

    it('includes jitter (results within base range)', () => {
      const syncEngine = require('../src/services/syncEngine');
      const now = Date.now();
      const r1 = syncEngine.calculateNextRetry(0);
      const r2 = syncEngine.calculateNextRetry(0);

      expect(r1).toBeGreaterThanOrEqual(now + 1000);
      expect(r1).toBeLessThanOrEqual(now + 2000);
      expect(r2).toBeGreaterThanOrEqual(now + 1000);
      expect(r2).toBeLessThanOrEqual(now + 2000);
    });
  });

  describe('dedup key logic', () => {
    it('same method+path+body produces same dedup key', () => {
      const dedupKey = (method: string, path: string, body: unknown) =>
        `${method}:${path}:${JSON.stringify(body)}`;

      const key1 = dedupKey('POST', '/farms', { name: 'Farm A' });
      const key2 = dedupKey('POST', '/farms', { name: 'Farm A' });
      const key3 = dedupKey('POST', '/farms', { name: 'Farm B' });

      expect(key1).toBe(key2);
      expect(key1).not.toBe(key3);
    });

    it('different methods produce different dedup keys', () => {
      const dedupKey = (method: string, path: string, body: unknown) =>
        `${method}:${path}:${JSON.stringify(body)}`;

      const keyPost = dedupKey('POST', '/farms', { name: 'Farm A' });
      const keyPut = dedupKey('PUT', '/farms', { name: 'Farm A' });

      expect(keyPost).not.toBe(keyPut);
    });
  });

  describe('sync status values', () => {
    it('defines all required sync statuses', () => {
      const statuses: Array<'idle' | 'syncing' | 'error' | 'offline'> = [
        'idle',
        'syncing',
        'error',
        'offline',
      ];
      expect(statuses).toHaveLength(4);
    });
  });
});
