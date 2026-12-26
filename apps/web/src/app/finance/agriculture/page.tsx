'use client';

import { useEffect, useState } from 'react';
import {
  RefreshCw,
  ShieldAlert,
  Leaf,
  BarChart3,
  Calculator,
  Wallet,
} from 'lucide-react';
import {
  agriculturalFinanceApi,
  formatMoney,
  formatDate,
  type AgProfitability,
  type BudgetVariance,
} from '../api';

export default function AgriculturalFinancePage() {
  const [scope, setScope] = useState<'FARM' | 'FIELD' | 'CROP_CYCLE' | 'BUDGET'>(
    'FARM',
  );
  const [id, setId] = useState<string>('');
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');
  const [pricePerUnit, setPricePerUnit] = useState<string>('');
  const [budgetedAmount, setBudgetedAmount] = useState<string>('');
  const [profitability, setProfitability] = useState<AgProfitability | null>(null);
  const [budgetVariance, setBudgetVariance] = useState<BudgetVariance | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoad = async () => {
    setLoading(true);
    setError(null);
    try {
      if (scope === 'BUDGET') {
        if (!id) throw new Error('Finance Entity ID wajib diisi.');
        const bv = await agriculturalFinanceApi.budgetVariance(
          id,
          Number(budgetedAmount || 0),
          from || undefined,
          to || undefined,
        );
        setBudgetVariance(bv);
      } else {
        if (!id) throw new Error('ID wajib diisi.');
        const pp = pricePerUnit ? Number(pricePerUnit) : undefined;
        let result: AgProfitability;
        if (scope === 'FARM') {
          result = await agriculturalFinanceApi.farmProfitability(
            id,
            from || undefined,
            to || undefined,
            pp,
          );
        } else if (scope === 'FIELD') {
          result = await agriculturalFinanceApi.fieldProfitability(
            id,
            from || undefined,
            to || undefined,
            pp,
          );
        } else {
          result = await agriculturalFinanceApi.cropCycleProfitability(
            id,
            from || undefined,
            to || undefined,
            pp,
          );
        }
        setProfitability(result);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data keuangan pertanian.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="finance-page">
      <section className="finance-hero">
        <h1>Keuangan Pertanian</h1>
        <p>Profitabilitas farm, field, dan crop cycle serta variansi anggaran.</p>
      </section>

      <section className="finance-controls">
        <div className="control-group">
          <label htmlFor="scope">Cakupan</label>
          <select id="scope" value={scope} onChange={(e) => setScope(e.target.value as any)}>
            <option value="FARM">Farm</option>
            <option value="FIELD">Field</option>
            <option value="CROP_CYCLE">Crop Cycle</option>
            <option value="BUDGET">Variansi Anggaran</option>
          </select>
        </div>
        <div className="control-group">
          <label htmlFor="id">ID Entitas</label>
          <input
            id="id"
            placeholder="Farm/Field/Crop Cycle ID atau Finance Entity ID"
            value={id}
            onChange={(e) => setId(e.target.value)}
          />
        </div>
        {scope !== 'BUDGET' && (
          <>
            <div className="control-group">
              <label htmlFor="from">Dari tanggal</label>
              <input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="control-group">
              <label htmlFor="to">Sampai tanggal</label>
              <input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className="control-group">
              <label htmlFor="pricePerUnit">Harga per unit (opsional)</label>
              <input
                id="pricePerUnit"
                type="number"
                step="0.01"
                placeholder="Contoh: 15000"
                value={pricePerUnit}
                onChange={(e) => setPricePerUnit(e.target.value)}
              />
            </div>
          </>
        )}
        {scope === 'BUDGET' && (
          <>
            <div className="control-group">
              <label htmlFor="budgetedAmount">Anggaran</label>
              <input
                id="budgetedAmount"
                type="number"
                step="0.01"
                placeholder="Contoh: 10000000"
                value={budgetedAmount}
                onChange={(e) => setBudgetedAmount(e.target.value)}
              />
            </div>
            <div className="control-group">
              <label htmlFor="from">Dari tanggal</label>
              <input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="control-group">
              <label htmlFor="to">Sampai tanggal</label>
              <input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </>
        )}
        <button className="action-btn action-btn-refresh" onClick={handleLoad} disabled={loading}>
          {loading ? 'Memuat…' : <><RefreshCw size={18} /> Hitung</>}
        </button>
      </section>

      {error && (
        <div className="finance-empty">
          <ShieldAlert size={24} />
          <p>{error}</p>
        </div>
      )}

      {scope !== 'BUDGET' && profitability && (
        <section className="finance-section">
          <h2>
            {profitability.scope} Profitability: {profitability.name}
          </h2>
          <div className="overview-grid">
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {formatMoney(profitability.totalCost, profitability.currency)}
                </div>
                <div className="overview-label">Total Biaya</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {profitability.costBreakdown.costPerHectare !== null
                    ? formatMoney(profitability.costBreakdown.costPerHectare, profitability.currency) + '/ha'
                    : '—'}
                </div>
                <div className="overview-label">Biaya per Hektar</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {profitability.costBreakdown.costPerKg !== null
                    ? formatMoney(profitability.costBreakdown.costPerKg, profitability.currency) + '/kg'
                    : '—'}
                </div>
                <div className="overview-label">Biaya per Kg</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {profitability.harvestQuantity !== null
                    ? profitability.harvestQuantity.toLocaleString('id-ID')
                    : '—'}
                </div>
                <div className="overview-label">Total Panen</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {profitability.revenue !== null
                    ? formatMoney(profitability.revenue, profitability.currency)
                    : '—'}
                </div>
                <div className="overview-label">Pendapatan</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {profitability.grossMargin !== null
                    ? formatMoney(profitability.grossMargin, profitability.currency)
                    : '—'}
                </div>
                <div className="overview-label">Margin Kotor</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {profitability.breakEvenYieldKg !== null
                    ? profitability.breakEvenYieldKg.toFixed(2) + ' kg'
                    : '—'}
                </div>
                <div className="overview-label">Break-even Yield</div>
              </div>
            </div>
          </div>
          <p className="note">{profitability.note}</p>
        </section>
      )}

      {scope === 'BUDGET' && budgetVariance && (
        <section className="finance-section">
          <h2>Variansi Anggaran</h2>
          <div className="overview-grid">
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {formatMoney(budgetVariance.budgetedAmount, budgetVariance.currency)}
                </div>
                <div className="overview-label">Anggaran</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {formatMoney(budgetVariance.actualCost, budgetVariance.currency)}
                </div>
                <div className="overview-label">Biaya Aktual</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {formatMoney(budgetVariance.variance, budgetVariance.currency)}
                </div>
                <div className="overview-label">Variansi</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {budgetVariance.variancePercent !== null
                    ? budgetVariance.variancePercent.toFixed(1) + '%'
                    : '—'}
                </div>
                <div className="overview-label">Variansi (%)</div>
              </div>
            </div>
            <div className="overview-card">
              <div className="overview-stat">
                <div className="overview-value">
                  {budgetVariance.overBudget ? 'Over Budget' : 'Dalam Anggaran'}
                </div>
                <div className="overview-label">Status</div>
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
