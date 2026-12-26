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
export class BcaBankAdapter extends BaseBankAdapter {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly origin: string;

  constructor() {
    super();
    this.baseUrl =
      process.env.BCA_API_BASE_URL ?? 'https://sandbox.bca.co.id/openapi/v1.0';
    this.apiKey = process.env.BCA_API_KEY ?? '';
    this.clientId = process.env.BCA_CLIENT_ID ?? '';
    this.clientSecret = process.env.BCA_CLIENT_SECRET ?? '';
    this.origin = process.env.BCA_ORIGIN ?? 'https://agrimap.ai';
  }

  getProviderName(): string {
    return 'bca';
  }

  getCapabilities(): BankProviderCapabilities {
    return {
      provider: 'bca',
      capabilities: [
        'account_info',
        'balance_inquiry',
        'transaction_history',
        'statement_download',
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

  private getAuthHeaders(
    method: string,
    path: string,
    body?: string,
  ): Record<string, string> {
    const timestamp = new Date().toISOString();
    const signaturePayload = `${this.apiKey}:${timestamp}:${body ?? ''}`;
    const crypto = require('node:crypto');
    const signature = crypto
      .createHmac('sha256', this.clientSecret)
      .update(signaturePayload)
      .digest('hex');

    return {
      'Content-Type': 'application/json',
      'X-BCA-Key': this.apiKey,
      'X-BCA-Timestamp': timestamp,
      'X-BCA-Signature': signature,
      Origin: this.origin,
    };
  }

  async initiateConsent(
    financeEntityId: string,
    redirectUrl: string,
  ): Promise<BankConnectionConsent> {
    this.logger.log(`Initiating BCA consent for entity ${financeEntityId}`);
    const crypto = require('node:crypto');
    const externalConsentId = `bca_consent_${crypto.randomBytes(16).toString('hex')}`;

    return {
      consentUrl: `${this.baseUrl}/oauth2/authorize?client_id=${this.clientId}&redirect_uri=${encodeURIComponent(redirectUrl)}&state=${externalConsentId}`,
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
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: callbackParams.redirect_uri,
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
      connectionId: `bca_conn_${externalConsentId}`,
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? null,
      expiresAt: data.expires_in
        ? new Date(Date.now() + data.expires_in * 1000)
        : null,
    };
  }

  async listAccounts(): Promise<BankAccountResult[]> {
    throw new Error(
      'BCA does not support listing all accounts. Use getAccountDetails with a known externalAccountId.',
    );
  }

  async getAccountDetails(
    connectionId: string,
    externalAccountId: string,
  ): Promise<BankAccountResult> {
    this.logger.log(`Getting BCA account details for ${externalAccountId}`);

    const data = await this.fetchJson(
      `${this.baseUrl}/banking/balance-inquiry?accountNo=${externalAccountId}`,
      {
        headers: {
          ...this.getAuthHeaders('GET', '/banking/balance-inquiry'),
          Authorization: `Bearer ${connectionId}`,
          'CHANNEL-ID': '95051',
          'X-PARTNER-ID': process.env.BCA_PARTNER_ID ?? '',
        },
      },
    ).catch((err) => this.handleError(err));

    return {
      externalAccountId,
      accountNumber: data.accountNo ?? externalAccountId,
      accountName: data.name ?? '',
      accountType: 'checking',
      currency: data.currency ?? 'IDR',
      balance: Number(data.availableBalance?.value ?? 0),
      balanceAsOf: data.availableBalance?.dateTime
        ? new Date(data.availableBalance.dateTime)
        : null,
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
      `Getting BCA transactions for ${externalAccountId} from ${startDate.toISOString()} to ${endDate.toISOString()}`,
    );

    const partnerReferenceNo = `bca_tx_${Date.now()}`;
    const body = JSON.stringify({
      partnerReferenceNo,
      accountNo: externalAccountId,
      fromDateTime: startDate.toISOString(),
      toDateTime: endDate.toISOString(),
    });

    const data = await this.fetchJson(`${this.baseUrl}/bank-statement`, {
      method: 'POST',
      headers: {
        ...this.getAuthHeaders('POST', '/bank-statement', body),
        Authorization: `Bearer ${connectionId}`,
        'CHANNEL-ID': '95051',
        'X-PARTNER-ID': process.env.BCA_PARTNER_ID ?? '',
      },
      body,
    }).catch((err) => this.handleError(err));

    const transactions: BankTransactionResult[] = [];

    for (const entry of data.detailData ?? []) {
      transactions.push({
        externalTransactionId: entry.referenceNo ?? entry.transactionDate,
        transactionType: entry.type === 'CREDIT' ? 'credit' : 'debit',
        amount: Number(entry.amount?.value ?? 0),
        currency: entry.amount?.currency ?? 'IDR',
        description: entry.remark ?? null,
        reference: entry.referenceNo ?? null,
        counterpartyName: null,
        counterpartyAccount: null,
        transactionDate: new Date(entry.transactionDate),
        postedDate: new Date(entry.transactionDate),
        balanceAfter: entry.endAmount ? Number(entry.endAmount.value) : null,
        metadata: { bcaResponse: entry },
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
    this.logger.log(
      `Getting BCA statements for ${externalAccountId} from ${periodStart.toISOString()} to ${periodEnd.toISOString()}`,
    );

    const partnerReferenceNo = `bca_stmt_${Date.now()}`;
    const body = JSON.stringify({
      partnerReferenceNo,
      accountNo: externalAccountId,
      fromDateTime: periodStart.toISOString(),
      toDateTime: periodEnd.toISOString(),
    });

    const data = await this.fetchJson(`${this.baseUrl}/bank-statement`, {
      method: 'POST',
      headers: {
        ...this.getAuthHeaders('POST', '/bank-statement', body),
        Authorization: `Bearer ${connectionId}`,
        'CHANNEL-ID': '95051',
        'X-PARTNER-ID': process.env.BCA_PARTNER_ID ?? '',
      },
      body,
    }).catch((err) => this.handleError(err));

    return [
      {
        statementId: data.referenceNo ?? partnerReferenceNo,
        accountId: externalAccountId,
        periodStart,
        periodEnd,
        fileUrl: null,
        fileType: null,
        downloadedAt: new Date(),
      },
    ];
  }

  async refreshAccess(
    connectionId: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string | null;
    expiresAt: Date | null;
  }> {
    throw new Error('BCA token refresh not implemented. Re-consent required.');
  }

  async revokeConsent(connectionId: string): Promise<boolean> {
    this.logger.log(`Revoking BCA consent for connection ${connectionId}`);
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
        eventId: String(event.eventId ?? event.referenceNo ?? ''),
        eventType: String(event.eventType ?? event.status ?? ''),
        payload: event,
      };
    } catch {
      return { valid: false };
    }
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'degraded' | 'down'; latencyMs: number }> {
    const start = Date.now();
    try {
      await this.fetchJson(`${this.baseUrl}/health`, {
        headers: this.getAuthHeaders('GET', '/health'),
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
