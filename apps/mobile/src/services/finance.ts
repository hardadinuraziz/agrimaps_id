import {
  financialCategoryRepository,
  financialTransactionRepository,
  financialBudgetRepository,
} from './repositories';
import type {
  OfflineFinancialCategory,
  OfflineFinancialTransaction,
  OfflineFinancialBudget,
  FinancialCategoryFormInput,
  FinancialTransactionFormInput,
  FinancialBudgetFormInput,
  FinancialSummary,
  FinancialTransactionType,
} from '../types/offline';

/**
 * Formats an amount in cents to a display string with currency symbol.
 * Money is always stored as integer cents; never use floating-point.
 */
export function formatMoney(amountCents: number, currency: string = 'IDR'): string {
  const abs = Math.abs(amountCents);
  const units = Math.floor(abs / 100);
  const cents = abs % 100;
  const sign = amountCents < 0 ? '-' : '';
  const symbol = currency === 'IDR' ? 'Rp' : currency === 'USD' ? '$' : currency;
  const formattedUnits = units.toLocaleString('id-ID');
  return `${sign}${symbol} ${formattedUnits},${cents.toString().padStart(2, '0')}`;
}

/**
 * Seeds default financial categories for an organization if none exist.
 */
export async function seedDefaultCategories(
  organizationId: string,
): Promise<void> {
  const existing = await financialCategoryRepository.getAll(organizationId);
  if (existing.length > 0) return;

  for (const cat of [
    { name: 'Penjualan Panen', type: 'income' as FinancialTransactionType, color: '#16a34a' },
    { name: 'Subsidi Pemerintah', type: 'income' as FinancialTransactionType, color: '#10b981' },
    { name: 'Lainnya (Pemasukan)', type: 'income' as FinancialTransactionType, color: '#3b82f6' },
    { name: 'Bibit & Pupuk', type: 'expense' as FinancialTransactionType, color: '#ef4444' },
    { name: 'Tenaga Kerja', type: 'expense' as FinancialTransactionType, color: '#f59e0b' },
    { name: 'Peralatan & Mesin', type: 'expense' as FinancialTransactionType, color: '#ec4899' },
    { name: 'Bahan Bakar', type: 'expense' as FinancialTransactionType, color: '#6366f1' },
    { name: 'Lainnya (Pengeluaran)', type: 'expense' as FinancialTransactionType, color: '#6b7280' },
  ]) {
    await financialCategoryRepository.create(cat, organizationId);
  }
}

/**
 * Gets all financial categories for an organization.
 */
export async function getFinancialCategories(
  organizationId: string,
): Promise<OfflineFinancialCategory[]> {
  return financialCategoryRepository.getAll(organizationId);
}

/**
 * Creates a new financial category.
 */
export async function createFinancialCategory(
  input: FinancialCategoryFormInput,
  organizationId: string,
): Promise<string> {
  return financialCategoryRepository.create(input, organizationId);
}

/**
 * Soft-deletes a financial category.
 */
export async function deleteFinancialCategory(id: string): Promise<void> {
  await financialCategoryRepository.softDelete(id);
}

/**
 * Gets all financial transactions for an organization.
 */
export async function getFinancialTransactions(
  organizationId: string,
): Promise<OfflineFinancialTransaction[]> {
  return financialTransactionRepository.getAll(organizationId);
}

/**
 * Creates a new financial transaction (queued for sync if offline).
 */
export async function createFinancialTransaction(
  input: FinancialTransactionFormInput,
  organizationId: string,
): Promise<string> {
  return financialTransactionRepository.create(input, organizationId);
}

/**
 * Soft-deletes a financial transaction.
 */
export async function deleteFinancialTransaction(id: string): Promise<void> {
  await financialTransactionRepository.softDelete(id);
}

/**
 * Gets the financial summary (income, expense, net profit) for an organization.
 */
export async function getFinancialSummary(
  organizationId: string,
): Promise<FinancialSummary> {
  const [summary, currencyRow] = await Promise.all([
    financialTransactionRepository.getSummary(organizationId),
    financialTransactionRepository.getAll(organizationId).then((txns) =>
      txns.length > 0 ? txns[0].currency : 'IDR',
    ),
  ]);
  const netProfitCents = summary.totalIncomeCents - summary.totalExpenseCents;
  return {
    totalIncomeCents: summary.totalIncomeCents,
    totalExpenseCents: summary.totalExpenseCents,
    netProfitCents,
    currency: currencyRow,
    transactionCount: summary.transactionCount,
  };
}

/**
 * Gets transactions grouped by category for charting.
 */
export async function getTransactionsByCategory(
  organizationId: string,
): Promise<Array<{
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  incomeCents: number;
  expenseCents: number;
  count: number;
}>> {
  return financialTransactionRepository.getTransactionsByCategory(organizationId);
}

/**
 * Gets all financial budgets for an organization.
 */
export async function getFinancialBudgets(
  organizationId: string,
): Promise<OfflineFinancialBudget[]> {
  return financialBudgetRepository.getAll(organizationId);
}

/**
 * Creates a new financial budget.
 */
export async function createFinancialBudget(
  input: FinancialBudgetFormInput,
  organizationId: string,
): Promise<string> {
  return financialBudgetRepository.create(input, organizationId);
}

/**
 * Soft-deletes a financial budget.
 */
export async function deleteFinancialBudget(id: string): Promise<void> {
  await financialBudgetRepository.softDelete(id);
}

/**
 * Marks a transaction as synced with the server.
 */
export async function markTransactionSynced(id: string, version: number): Promise<void> {
  await financialTransactionRepository.markSynced(id, version);
}

/**
 * Marks a category as synced with the server.
 */
export async function markCategorySynced(id: string, version: number): Promise<void> {
  await financialCategoryRepository.markSynced(id, version);
}

/**
 * Marks a budget as synced with the server.
 */
export async function markBudgetSynced(id: string, version: number): Promise<void> {
  await financialBudgetRepository.markSynced(id, version);
}
