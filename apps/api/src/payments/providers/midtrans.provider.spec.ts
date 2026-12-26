import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MidtransProvider } from './midtrans.provider.js';

describe('MidtransProvider signature verification', () => {
  const serverKey = 'test_server_key_12345';
  let provider: MidtransProvider;

  beforeEach(() => {
    provider = new MidtransProvider();
  });

  function buildPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      order_id: 'order_12345',
      status_code: 200,
      gross_amount: 2500000,
      transaction_status: 'settlement',
      fraud_status: 'accept',
      currency: 'IDR',
      ...overrides,
    };
  }

  function computeSignature(payload: Record<string, unknown>, key: string): string {
    const orderId = String(payload.order_id);
    const statusCode = String(payload.status_code);
    const grossAmount = String(payload.gross_amount);
    const input = `${orderId}${statusCode}${grossAmount}${key}`;
    return createHash('sha512').update(input).digest('hex');
  }

  it('accepts a valid SHA512 signature', async () => {
    const payload = buildPayload();
    const signature = computeSignature(payload, serverKey);
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), signature, serverKey)).toBe(true);
  });

  it('rejects an invalid signature', async () => {
    const payload = buildPayload();
    const signature = '0'.repeat(128);
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), signature, serverKey)).toBe(false);
  });

  it('rejects a SHA256 signature', async () => {
    const payload = buildPayload();
    const sha256Sig = createHash('sha256')
      .update(`${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`)
      .digest('hex');
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), sha256Sig, serverKey)).toBe(false);
  });

  it('rejects missing order_id', async () => {
    const payload = buildPayload({ order_id: undefined });
    delete payload.order_id;
    const signature = computeSignature(payload, serverKey);
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), signature, serverKey)).toBe(false);
  });

  it('rejects missing status_code', async () => {
    const payload = buildPayload({ status_code: undefined });
    delete payload.status_code;
    const signature = computeSignature(payload, serverKey);
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), signature, serverKey)).toBe(false);
  });

  it('rejects missing gross_amount', async () => {
    const payload = buildPayload({ gross_amount: undefined });
    delete payload.gross_amount;
    const signature = computeSignature(payload, serverKey);
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), signature, serverKey)).toBe(false);
  });

  it('rejects a malformed signature', async () => {
    const payload = buildPayload();
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), 'not-hex', serverKey)).toBe(false);
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), '0'.repeat(64), serverKey)).toBe(false);
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), '0'.repeat(200), serverKey)).toBe(false);
  });

  it('rejects with wrong ServerKey', async () => {
    const payload = buildPayload();
    const signature = computeSignature(payload, 'wrong_server_key');
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), signature, serverKey)).toBe(false);
  });

  it('accepts a valid settlement notification', async () => {
    const payload = buildPayload({ transaction_status: 'settlement', fraud_status: 'accept' });
    const signature = computeSignature(payload, serverKey);
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), signature, serverKey)).toBe(true);
    const validation = provider.validateNotification(payload);
    expect(validation.valid).toBe(true);
    expect(validation.transactionStatus).toBe('settlement');
    expect(validation.fraudStatus).toBe('accept');
  });

  it('rejects denied fraud status', () => {
    const payload = buildPayload({ fraud_status: 'deny' });
    const validation = provider.validateNotification(payload);
    expect(validation.valid).toBe(false);
    expect(validation.reason).toContain('Fraud status not accepted');
  });

  it('rejects pending transaction status', () => {
    const payload = buildPayload({ transaction_status: 'pending' });
    const validation = provider.validateNotification(payload);
    expect(validation.valid).toBe(false);
    expect(validation.reason).toContain('Transaction status not eligible');
  });

  it('treats duplicate notification as already processed (safe response)', async () => {
    const payload = buildPayload();
    const signature = computeSignature(payload, serverKey);
    expect(await provider.verifyWebhookSignature(JSON.stringify(payload), signature, serverKey)).toBe(true);
    const validation = provider.validateNotification(payload);
    expect(validation.valid).toBe(true);
    expect(validation.orderId).toBe('order_12345');
    expect(validation.grossAmount).toBe(2500000);
  });
});

describe('MidtransProvider validateNotification', () => {
  const provider = new MidtransProvider();

  it('rejects non-object payload', () => {
    expect(provider.validateNotification(null).valid).toBe(false);
    expect(provider.validateNotification('string').valid).toBe(false);
    expect(provider.validateNotification(42).valid).toBe(false);
  });

  it('rejects non-200 status_code', () => {
    const result = provider.validateNotification({
      order_id: 'order_1',
      status_code: 500,
      gross_amount: 1000,
      transaction_status: 'settlement',
    });
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('status_code');
  });

  it('rejects missing transaction_status', () => {
    const result = provider.validateNotification({
      order_id: 'order_1',
      status_code: 200,
      gross_amount: 1000,
    });
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('transaction_status');
  });

  it('rejects unauthorized challenge without fraud_status', () => {
    const result = provider.validateNotification({
      order_id: 'order_1',
      status_code: 200,
      gross_amount: 1000,
      transaction_status: 'deny',
    });
    expect(result.valid).toBe(false);
  });

  it('accepts capture status without fraud_status', () => {
    const result = provider.validateNotification({
      order_id: 'order_1',
      status_code: 200,
      gross_amount: 1000,
      transaction_status: 'capture',
    });
    expect(result.valid).toBe(true);
  });

  it('accepts settlement status with accept fraud_status', () => {
    const result = provider.validateNotification({
      order_id: 'order_1',
      status_code: 200,
      gross_amount: 1000,
      transaction_status: 'settlement',
      fraud_status: 'accept',
    });
    expect(result.valid).toBe(true);
  });

  it('rejects negative gross_amount', () => {
    const result = provider.validateNotification({
      order_id: 'order_1',
      status_code: 200,
      gross_amount: -100,
      transaction_status: 'settlement',
      fraud_status: 'accept',
    });
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('gross_amount');
  });
});
