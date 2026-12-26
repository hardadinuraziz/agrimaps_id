'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldAlert,
  CreditCard,
  Wallet,
  TrendingUp,
  TrendingDown,
  BarChart3,
} from 'lucide-react';
import {
  customerFinanceApi,
  formatMoney,
  formatDate,
  type FinanceEntity,
  type IncomeStatement,
  type Receivable,
  type Payable,
  type Cashflow,
  type TrialBalance,
} from '../api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

export default function CustomerFinancePage() {
  const [entity, setEntity] = useState<FinanceEntity | null>(null);
  const [incomeStatement, setIncomeStatement] = useState<IncomeStatement | null>(null);
  const [receivables, setReceivables] = useState<Receivable[]>([]);
  const [payables, setPayables] = useState<Payable[]>([]);
  const [cashflow, setCashflow] = useState<Cashflow | null>(null);
  const [trialBalance, setTrialBalance] = useState<TrialBalance | null>(null);
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');
  const [asOfDate, setAsOfDate] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const load = async () => {
      try {
        const ent = await customerFinanceApi.getEntity();
        if (!active) return;
        setEntity(ent);

        const f = from || monthAgo;
        const t = to || today;
        const asOf = asOfDate || today;

        const [is, rc, py, cf, tb] = await Promise.all([
          customerFinanceApi.incomeStatement(ent.financeEntityId, f, t),
          customerFinanceApi.receivables(ent.financeEntityId),
          customerFinanceApi.payables(ent.financeEntityId),
          customerFinanceApi.cashflow(ent.financeEntityId, f, t),
          customerFinanceApi.trialBalance(ent.financeEntityId, asOf),
        ]);
        if (!active) return;
        setIncomeStatement(is);
        setReceivables(rc);
        setPayables(py);
        setCashflow(cf);
        setTrialBalance(tb);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat data keuangan pelanggan.');
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => { active = false; };
  }, [from, to, asOfDate]);

  if (loading) {
    return (
      <div className="finance-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat data keuangan pelanggan…</p>
      </div>
    );
  }

  if (error || !entity) {
    return (
      <div className="finance-empty">
        <ShieldAlert size={24} />
        <p>{error || 'Entitas keuangan tidak tersedia.'}</p>
      </div>
    );
  }

  return (
    <main className="finance-page">
      <section className="finance-hero">
        <h1>Keuangan Pelanggan</h1>
        <p>
          Laporan keuangan untuk organisasi <strong>{entity.name}</strong> (ID: {entity.key}).
        </p>
      </section>

      <section className="finance-controls">
        <div className="control-group">
          <label htmlFor="from">Dari tanggal</label>
          <input
            id="from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="control-group">
          <label htmlFor="to">Sampai tanggal</label>
          <input
            id="to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <div className="control-group">
          <label htmlFor="asOfDate">Tanggal saldo</label>
          <input
            id="asOfDate"
            type="date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
          />
        </div>
        <button
          className="action-btn action-btn-refresh"
          onClick={() => window.location.reload()}
        >
          <RefreshCw size={18} />
          Segarkan
        </button>
      </section>

      <section className="finance-overview">
        <div className="overview-card">
          <div className="overview-icon"><TrendingUp size={20} /></div>
          <div className="overview-stat">
            <div className="overview-value">
              {incomeStatement ? formatMoney(incomeStatement.totalRevenue, entity.functionalCurrency) : '—'}
            </div>
            <div className="overview-label">Total Pendapatan</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon"><TrendingDown size={20} /></div>
          <div className="overview-stat">
            <div className="overview-value">
              {incomeStatement ? formatMoney(incomeStatement.totalExpenses, entity.functionalCurrency) : '—'}
            </div>
            <div className="overview-label">Total Beban</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon"><Wallet size={20} /></div>
          <div className="overview-stat">
            <div className="overview-value">
              {incomeStatement ? formatMoney(incomeStatement.netIncome, entity.functionalCurrency) : '—'}
            </div>
            <div className="overview-label">Laba Bersih</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon"><CreditCard size={20} /></div>
          <div className="overview-stat">
            <div className="overview-value">
              {receivables.length > 0
                ? formatMoney(
                    receivables.reduce((s, r) => s + r.amount, 0),
                    entity.functionalCurrency,
                  )
                : '—'}
            </div>
            <div className="overview-label">Piutang ({receivables.length})</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon"><Wallet size={20} /></div>
          <div className="overview-stat">
            <div className="overview-value">
              {payables.length > 0
                ? formatMoney(
                    payables.reduce((s, p) => s + p.amount, 0),
                    entity.functionalCurrency,
                  )
                : '—'}
            </div>
            <div className="overview-label">Hutang ({payables.length})</div>
          </div>
        </div>
      </section>

      <section className="finance-section">
        <h2>Laporan Laba Rugi</h2>
        <div className="finance-table-wrap">
          <table className="finance-table">
            <thead>
              <tr>
                <th>Akun</th>
                <th>Kode</th>
                <th>Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {incomeStatement?.revenueAccounts.map((acc) => (
                <tr key={acc.code}>
                  <td>{acc.name}</td>
                  <td>{acc.code}</td>
                  <td>{formatMoney(acc.amount, entity.functionalCurrency)}</td>
                </tr>
              ))}
              {incomeStatement?.expenseAccounts.map((acc) => (
                <tr key={acc.code}>
                  <td>{acc.name}</td>
                  <td>{acc.code}</td>
                  <td>{formatMoney(acc.amount, entity.functionalCurrency)}</td>
                </tr>
              ))}
              <tr className="total-row">
                <td>Net Income</td>
                <td></td>
                <td>
                  {formatMoney(incomeStatement?.netIncome ?? 0, entity.functionalCurrency)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="finance-section">
        <h2>Piutang</h2>
        <div className="finance-table-wrap">
          <table className="finance-table">
            <thead>
              <tr>
                <th>Pelanggan</th>
                <th>Jumlah</th>
                <th>Jatuh Tempo</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {receivables.map((r) => (
                <tr key={r.id}>
                  <td>{r.customerName ?? '—'}</td>
                  <td>{formatMoney(r.amount, entity.functionalCurrency)}</td>
                  <td>{formatDate(r.dueDate)}</td>
                  <td>{r.status}</td>
                </tr>
              ))}
              {receivables.length === 0 && (
                <tr>
                  <td colSpan={4}>Belum ada piutang.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="finance-section">
        <h2>Hutang</h2>
        <div className="finance-table-wrap">
          <table className="finance-table">
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Jumlah</th>
                <th>Jatuh Tempo</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {payables.map((p) => (
                <tr key={p.id}>
                  <td>{p.vendorName ?? '—'}</td>
                  <td>{formatMoney(p.amount, entity.functionalCurrency)}</td>
                  <td>{formatDate(p.dueDate)}</td>
                  <td>{p.status}</td>
                </tr>
              ))}
              {payables.length === 0 && (
                <tr>
                  <td colSpan={4}>Belum ada hutang.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="finance-section">
        <h2>Arus Kas</h2>
        <div className="overview-card" style={{ gridColumn: '1 / -1' }}>
          <div className="overview-stat">
            <div className="overview-value">
              {cashflow ? formatMoney(cashflow.inflow, entity.functionalCurrency) : '—'}
            </div>
            <div className="overview-label">Pemasukan</div>
          </div>
          <div className="overview-stat">
            <div className="overview-value">
              {cashflow ? formatMoney(cashflow.outflow, entity.functionalCurrency) : '—'}
            </div>
            <div className="overview-label">Pengeluaran</div>
          </div>
          <div className="overview-stat">
            <div className="overview-value">
              {cashflow ? formatMoney(cashflow.net, entity.functionalCurrency) : '—'}
            </div>
            <div className="overview-label">Netto</div>
          </div>
        </div>
      </section>

      <section className="finance-section">
        <h2>Neraca Saldo</h2>
        <div className="finance-table-wrap">
          <table className="finance-table">
            <thead>
              <tr>
                <th>Akun</th>
                <th>Kode</th>
                <th>Tipe</th>
                <th>Debet</th>
                <th>Kredit</th>
              </tr>
            </thead>
            <tbody>
              {trialBalance?.accounts.map((acc) => (
                <tr key={acc.code}>
                  <td>{acc.name}</td>
                  <td>{acc.code}</td>
                  <td>{acc.type}</td>
                  <td>{formatMoney(acc.debit, entity.functionalCurrency)}</td>
                  <td>{formatMoney(acc.credit, entity.functionalCurrency)}</td>
                </tr>
              ))}
              <tr className="total-row">
                <td>Total</td>
                <td></td>
                <td></td>
                <td>
                  {formatMoney(trialBalance?.totalDebit ?? 0, entity.functionalCurrency)}
                </td>
                <td>
                  {formatMoney(trialBalance?.totalCredit ?? 0, entity.functionalCurrency)}
                </td>
              </tr>
              <tr>
                <td colSpan={4}>Seimbang</td>
                <td>
                  {trialBalance?.balanced ? 'Ya' : 'Tidak'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
