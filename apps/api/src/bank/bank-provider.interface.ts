export const BankProviderCapability = {
  ACCOUNT_INFO: 'account_info',
  BALANCE_INQUIRY: 'balance_inquiry',
  TRANSACTION_HISTORY: 'transaction_history',
  STATEMENT_DOWNLOAD: 'statement_download',
  WEBHOOK: 'webhook',
  SANDBOX: 'sandbox',
} as const;

export type BankProviderCapability =
  (typeof BankProviderCapability)[keyof typeof BankProviderCapability];

export type BankProviderStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'EXPIRED'
  | 'REVOKED'
  | 'ERROR'
  | 'MANUAL_IMPORT';

export type BankConnectionConsent = {
  consentUrl: string;
  externalConsentId: string;
  expiresAt: Date;
  scope: string[];
};

export type BankAccountResult = {
  externalAccountId: string;
  accountNumber: string;
  accountName: string;
  accountType: string;
  currency: string;
  balance: number;
  balanceAsOf: Date | null;
  isActive: boolean;
};

export type BankTransactionResult = {
  externalTransactionId: string;
  transactionType: 'debit' | 'credit' | 'transfer' | 'fee' | 'interest' | 'adjustment';
  amount: number;
  currency: string;
  description: string | null;
  reference: string | null;
  counterpartyName: string | null;
  counterpartyAccount: string | null;
  transactionDate: Date;
  postedDate: Date | null;
  balanceAfter: number | null;
  metadata: Record<string, unknown>;
};

export type BankStatementResult = {
  statementId: string;
  accountId: string;
  periodStart: Date;
  periodEnd: Date;
  fileUrl: string | null;
  fileType: string | null;
  downloadedAt: Date | null;
};

export type BankProviderCapabilities = {
  provider: string;
  capabilities: BankProviderCapability[];
  supportedCurrencies: string[];
  supportedCountries: string[];
  sandboxAvailable: boolean;
  requiresContract: boolean;
  consentRequired: boolean;
  readOnlyByDefault: boolean;
};

export type WebhookVerificationResult = {
  valid: boolean;
  eventId?: string;
  eventType?: string;
  payload?: Record<string, unknown>;
};

export abstract class BankProviderInterface {
  abstract getProviderName(): string;

  abstract getCapabilities(): BankProviderCapabilities;

  abstract initiateConsent(
    financeEntityId: string,
    redirectUrl: string,
  ): Promise<BankConnectionConsent>;

  abstract completeConsent(
    financeEntityId: string,
    externalConsentId: string,
    callbackParams: Record<string, string>,
  ): Promise<{
    connectionId: string;
    accessToken: string;
    refreshToken: string | null;
    expiresAt: Date | null;
  }>;

  abstract listAccounts(
    connectionId: string,
  ): Promise<BankAccountResult[]>;

  abstract getAccountDetails(
    connectionId: string,
    externalAccountId: string,
  ): Promise<BankAccountResult>;

  abstract getBalance(
    connectionId: string,
    externalAccountId: string,
  ): Promise<{ balance: number; currency: string; asOf: Date }>;

  abstract getTransactions(
    connectionId: string,
    externalAccountId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<BankTransactionResult[]>;

  abstract getStatements(
    connectionId: string,
    externalAccountId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<BankStatementResult[]>;

  abstract refreshAccess(
    connectionId: string,
  ): Promise<{ accessToken: string; refreshToken: string | null; expiresAt: Date | null }>;

  abstract revokeConsent(connectionId: string): Promise<boolean>;

  abstract verifyWebhook(
    payload: string | Buffer,
    signature: string | undefined,
    secret: string,
  ): Promise<WebhookVerificationResult>;

  abstract healthCheck(): Promise<{ status: 'healthy' | 'degraded' | 'down'; latencyMs: number }>;

  abstract getConnectionStatus(connectionId: string): Promise<BankProviderStatus>;

  encryptCredential(value: string): string {
    const key = process.env.BANK_CREDENTIAL_ENCRYPTION_KEY;
    if (!key) {
      throw new Error('BANK_CREDENTIAL_ENCRYPTION_KEY is not configured');
    }
    const iv = require('node:crypto').randomBytes(16);
    const cipher = require('node:crypto').createCipheriv(
      'aes-256-cbc',
      Buffer.from(key, 'hex').slice(0, 32),
      iv,
    );
    let encrypted = cipher.update(value, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return `${iv.toString('hex')}:${encrypted}`;
  }

  decryptCredential(encryptedValue: string): string {
    const key = process.env.BANK_CREDENTIAL_ENCRYPTION_KEY;
    if (!key) {
      throw new Error('BANK_CREDENTIAL_ENCRYPTION_KEY is not configured');
    }
    const parts = encryptedValue.split(':');
    if (parts.length !== 2) {
      throw new Error('Invalid encrypted credential format');
    }
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    const decipher = require('node:crypto').createDecipheriv(
      'aes-256-cbc',
      Buffer.from(key, 'hex').slice(0, 32),
      iv,
    );
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
}
