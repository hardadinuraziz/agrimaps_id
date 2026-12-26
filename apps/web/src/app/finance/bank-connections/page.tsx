'use client';

import { useEffect, useState, FormEvent } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  Banknote,
  AlertCircle,
} from 'lucide-react';
import { bankApi, formatMoney } from '../api';

const BANK_PROVIDERS = [
  { id: 'bca', name: 'Bank Central Asia (BCA)' },
  { id: 'mandiri', name: 'Bank Mandiri' },
  { id: 'bri', name: 'Bank Rakyat Indonesia (BRI)' },
  { id: 'bni', name: 'Bank Negara Indonesia (BNI)' },
  { id: 'bsi', name: 'Bank Syariah Indonesia (BSI)' },
  { id: 'cimb_niaga', name: 'CIMB Niaga' },
  { id: 'permata', name: 'Bank Permata' },
];

export default function BankConnectionsPage() {
  const [connections, setConnections] = useState<ReturnType<typeof bankApi.listConnections> extends Promise<infer T> ? T : never>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [redirectUrl, setRedirectUrl] = useState<string>('');

  useEffect(() => {
    setRedirectUrl(`${window.location.origin}/finance/bank-connections/callback`);
  }, []);

  useEffect(() => {
    let active = true;
    bankApi.listConnections()
      .then((conns) => {
        if (active) {
          setConnections(conns);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat koneksi bank.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  const handleConnect = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) return;
    setConnecting(true);
    try {
      const data = await bankApi.connectBank({
        provider: selectedProvider,
        redirectUrl,
      });
      window.location.href = data.consentUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghubungkan bank.');
    } finally {
      setConnecting(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!window.confirm('Yakin ingin mencabut koneksi ini?')) return;
    try {
      await bankApi.revokeBankConnection(id);
      setConnections((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, connectionStatus: 'REVOKED' } : c,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencabut koneksi.');
    }
  };

  if (loading) {
    return (
      <div className="bank-conn-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat koneksi bank…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bank-conn-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="bank-connections-page">
      <section className="bank-conn-hero">
        <h1>Koneksi Bank</h1>
        <p>Hubungkan rekening bank Anda untuk sinkronisasi transaksi otomatis.</p>
      </section>

      <section className="bank-conn-providers">
        <h2>Pilih Bank</h2>
        <div className="provider-grid">
          {BANK_PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`provider-btn ${selectedProvider === p.id ? 'provider-btn-active' : ''}`}
              onClick={() => setSelectedProvider(p.id)}
            >
              <Banknote size={16} />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
        {selectedProvider && (
          <div className="connect-form">
            <label>URL Redirect (callback):</label>
            <input
              type="text"
              value={redirectUrl}
              onChange={(e) => setRedirectUrl(e.target.value)}
              readOnly
              className="redirect-input"
            />
            <button
              type="submit"
              onClick={handleConnect}
              className="connect-btn"
              disabled={connecting}
            >
              {connecting ? 'Menghubungkan…' : 'Hubungkan Bank'}
            </button>
          </div>
        )}
      </section>

      <section className="bank-conn-list">
        <h2>Koneksi Bank Aktif</h2>
        {connections.length === 0 ? (
          <p className="empty-state">
            Belum ada koneksi bank. Pilih bank di atas untuk memulai.
          </p>
        ) : (
          <div className="bank-connection-list">
            {connections.map((conn) => (
              <div key={conn.id} className="bank-connection-card">
                <div className="bank-connection-header">
                  <div className="bank-connection-provider">{conn.provider}</div>
                  <span className={`status-badge ${conn.connectionStatus}`}>
                    {conn.connectionStatus}
                  </span>
                </div>
                <div className="bank-connection-details">
                  <div className="detail-row">
                    <span>Status:</span>
                    <span>{conn.connectionStatus}</span>
                  </div>
                  <div className="detail-row">
                    <span>Hanya baca:</span>
                    <span>{conn.isReadOnly ? 'Ya' : 'Tidak'}</span>
                  </div>
                  <div className="detail-row">
                    <span>Berakhir konsentrasi:</span>
                    <span>
                      {conn.consentExpiresAt
                        ? new Date(conn.consentExpiresAt).toLocaleString('id-ID')
                        : '-'}
                    </span>
                  </div>
                </div>
                <div className="bank-accounts-list">
                  {conn.bankAccounts.map((acc) => (
                    <div key={acc.id} className="bank-account-row">
                      <div className="bank-account-info">
                        <div className="bank-account-number">{acc.accountNumber}</div>
                        <div className="bank-account-name">{acc.accountName}</div>
                      </div>
                      <div className="bank-account-balance">
                        {acc.currency} {formatMoney(acc.balance, acc.currency)}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="revoke-btn"
                  onClick={() => handleRevoke(conn.id)}
                >
                  <AlertCircle size={16} />
                  Cabut Koneksi
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}




