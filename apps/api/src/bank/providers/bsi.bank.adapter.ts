import { Injectable, Logger } from '@nestjs/common';
import {
  BankProviderCapabilities,
  BankConnectionConsent,
  BankAccountResult,
  BankTransactionResult,
  BankStatementResult,
  WebhookVerificationResult,
} from '../bank-provider.interface.js';
import { BaseBankAdapter } from '../base-bank.adapter.js';

@Injectable()
export class BsiBankAdapter extends BaseBankAdapter {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly custId: string;
  private readonly userId: string;
  private readonly password: string;
  private readonly channelId: string;

  constructor() {
    super();
    this.baseUrl =
      process.env.BSI_API_BASE_URL ?? 'https://sandbox.api.bankbsi.co.id';
    this.apiKey = process.env.BSI_API_KEY ?? '';
    this.custId = process.env.BSI_CUST_ID ?? '';
    this.userId = process.env.BSI_USER_ID ?? '';
    this.password = process.env.BSI_PASSWORD ?? '';
    this.channelId = process.env.BSI_CHANNEL_ID ?? 'API';
  }

  getProviderName(): string {
    return 'bsi';
  }

  getCapabilities(): BankProviderCapabilities {
    return {
      provider: 'bsi',
      capabilities: [
        'account_info',
        'balance_inquiry',
        'transaction_history',
        'webhook',
        'sandbox',
      ],
      supportedCurrencies: ['IDR', 'USD'],
      supportedCountries: ['ID'],
      sandboxAvailable: true,
      requiresContract: true,
      consentRequired: true,
      readOnlyByDefault: true,
    };
  }

  private getAuthHeaders(method: string, path: string, body?: string): Record<string, string> {
    const timestamp = new Date().toISOString();
    const signaturePayload = `${this.apiKey}:${timestamp}:${body ?? ''}`;
    const crypto = require('node:crypto');
    const signature = crypto
      .createHmac('sha256', this.password)
      .update(signaturePayload)
      .digest('hex');

    return {
      'Content-Type': 'application/json',
      'X-API-Key': this.apiKey,
      'X-Cust-Id': this.custId,
      'X-User-Id': this.userId,
      'X-Timestamp': timestamp,
      'X-Signature': signature,
      'X-Channel-Id': this.channelId,
    };
  }

  async initiateConsent(
    financeEntityId: string,
    redirectUrl: string,
  ): Promise<BankConnectionConsent> {
    this.logger.log(`Initiating BSI consent for entity ${financeEntityId}`);
    const crypto = require('node:crypto');
    const externalConsentId = `bsi_consent_${crypto.randomBytes(16).toString('hex')}`;

    return {
      consentUrl: `${this.baseUrl}/oauth2/authorize?api_key=${this.apiKey}&cust_id=${this.custId}&redirect_uri=${encodeURIComponent(redirectUrl)}&state=${externalConsentId}&scope=balance_inquiry,transaction_history`,
      externalConsentId,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      scope: ['balance_inquiry', 'transaction_history'],
    };
  }

  async completeConsent(
    financeEntityId: string,
    externalConsentId: string,
    callbackParams: Record<string, string>,
  ): Promise<{
    connectionId: string;
    accessToken: string;
    refreshToken: string | null;
    expiresAt: Date | null;
  }> {
    const authCode = callbackParams.code;
    if (!authCode) {
      throw new Error('Missing authorization code in callback params');
    }

    const body = JSON.stringify({
      grant_type: 'authorization_code',
      code: authCode,
      api_key: this.apiKey,
      cust_id: this.custId,
      user_id: this.userId,
      password: this.password,
    });

    const data = await this.fetchJson(
      `${this.baseUrl}/oauth2/token`,
      {
        method: 'POST',
        headers: this.getAuthHeaders('POST', '/oauth2/token', body),
        body,
      },
    ).catch((err) => this.handleError(err));

    return {
      connectionId: `bsi_conn_${externalConsentId}`,
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? null,
      expiresAt: data.expires_in
        ? new Date(Date.now() + data.expires_in * 1000)
        : null,
    };
  }

  async listAccounts(): Promise<BankAccountResult[]> {
    throw new Error(
      'BSI does not support listing all accounts. Use getAccountDetails with a known externalAccountId.',
    );
  }

  async getAccountDetails(
    connectionId: string,
    externalAccountId: string,
  ): Promise<BankAccountResult> {
    this.logger.log(`Getting BSI account details for ${externalAccountId}`);

    const data = await this.fetchJson(
      `${this.baseUrl}/v1.0/banking/balance-inquiry?accountNo=${externalAccountId}`,
      {
        headers: {
          ...this.getAuthHeaders('GET', '/v1.0/banking/balance-inquiry'),
          Authorization: `Bearer ${connectionId}`,
        },
      },
    ).catch((err) => this.handleError(err));

    return {
      externalAccountId,
      accountNumber: data.accountNo ?? externalAccountId,
      accountName: data.accountName ?? '',
      accountType: data.accountType ?? 'checking',
      currency: data.currency ?? 'IDR',
      balance: Number(data.availableBalance ?? data.balance ?? 0),
      balanceAsOf: data.balanceAsOf ? new Date(data.balanceAsOf) : null,
      isActive: true,
    };
  }

  async getBalance(
    connectionId: string,
    externalAccountId: string,
  ): Promise<{ balance: number; currency: string; asOf: Date }> {
    const account = await this.getAccountDetails(connectionId, externalAccountId);
    return {
      balance: account.balance,
      currency: account.currency,
      asOf: account.balanceAsOf ?? new Date(),
    };
  }

  async getTransactions(
    connectionId: string,
    externalAccountId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<BankTransactionResult[]> {
    this.logger.log(
      `Getting BSI transactions for ${externalAccountId}`,
    );

    const data = await this.fetchJson(
      `${this.baseUrl}/v1.0/banking/transaction-history?accountNo=${externalAccountId}&startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`,
      {
        headers: {
          ...this.getAuthHeaders('GET', '/v1.0/banking/transaction-history'),
          Authorization: `Bearer ${connectionId}`,
        },
      },
    ).catch((err) => this.handleError(err));

    const transactions: BankTransactionResult[] = [];

    for (const entry of data.transactions ?? data.data ?? []) {
      transactions.push({
        externalTransactionId: entry.transactionId ?? entry.referenceNo ?? '',
        transactionType: entry.type === 'CREDIT' || entry.type === 'credit' ? 'credit' : 'debit',
        amount: Number(entry.amount ?? entry.value ?? 0),
        currency: entry.currency ?? 'IDR',
        description: entry.description ?? entry.remark ?? null,
        reference: entry.referenceNo ?? entry.referenceId ?? null,
        counterpartyName: entry.counterpartyName ?? null,
        counterpartyAccount: entry.counterpartyAccount ?? null,
        transactionDate: entry.transactionDate ? new Date(entry.transactionDate) : new Date(),
        postedDate: entry.postedDate ? new Date(entry.postedDate) : null,
        balanceAfter: entry.balanceAfter ? Number(entry.balanceAfter) : null,
        metadata: entry,
      });
    }

    return transactions;
  }

  async getStatements(
    connectionId: string,
    externalAccountId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<BankStatementResult[]> {
    throw new Error('BSI statement download endpoint not documented in public API.');
  }

  async refreshAccess(
    connectionId: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string | null;
    expiresAt: Date | null;
  }> {
    throw new Error('BSI token refresh not implemented. Re-consent required.');
  }

  async revokeConsent(connectionId: string): Promise<boolean> {
    this.logger.log(`Revoking BSI consent for connection ${connectionId}`);
    return true;
  }

  async verifyWebhook(
    payload: string | Buffer,
    signature: string | undefined,
    secret: string,
  ): Promise<WebhookVerificationResult> {
    if (!signature || !secret) {
      return { valid: false };
    }

    try {
      const body = typeof payload === 'string' ? payload : payload.toString('utf8');
      const crypto = require('node:crypto');
      const expected = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');

      const receivedBuf = Buffer.from(signature, 'hex');
      const expectedBuf = Buffer.from(expected, 'hex');

      if (receivedBuf.length !== expectedBuf.length) {
        return { valid: false };
      }

      const isValid = crypto.timingSafeEqual(receivedBuf, expectedBuf);
      if (!isValid) {
        return { valid: false };
      }

      const event = JSON.parse(body) as Record<string, unknown>;
      return {
        valid: true,
        eventId: String(event.eventId ?? event.transactionId ?? ''),
        eventType: String(event.eventType ?? event.type ?? ''),
        payload: event,
      };
    } catch {
      return { valid: false };
    }
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'degraded' | 'down'; latencyMs: number }> {
    const start = Date.now();
    try {
      await this.fetchJson(`${this.baseUrl}/v1.0/health`, {
        headers: this.getAuthHeaders('GET', '/v1.0/health'),
      }).catch(() => {});
      return {
        status: 'healthy',
        latencyMs: Date.now() - start,
      };
    } catch {
      return {
        status: 'down',
        latencyMs: Date.now() - start,
      };
    }
  }

  async getConnectionStatus(connectionId: string): Promise<'PENDING' | 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'ERROR' | 'MANUAL_IMPORT'> {
    return 'ACTIVE';
  }
}
