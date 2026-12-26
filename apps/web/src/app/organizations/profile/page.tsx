'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ArrowLeft, Building2, ShieldAlert, Edit3, Trash2 } from 'lucide-react';
import { orgProfileApi } from './api';

export default function OrganizationProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    businessType: '',
    taxId: '',
    phone: '',
    address: '',
    city: '',
    country: '',
    postalCode: '',
    website: '',
    logoUrl: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const p = await orgProfileApi.getProfile();
      setProfile(p);
      setForm({
        businessType: p.businessType ?? '',
        taxId: p.taxId ?? '',
        phone: p.phone ?? '',
        address: p.address ?? '',
        city: p.city ?? '',
        country: p.country ?? '',
        postalCode: p.postalCode ?? '',
        website: p.website ?? '',
        logoUrl: p.logoUrl ?? '',
      });
    } catch (cause: any) {
      setError(cause instanceof Error ? cause.message : 'Gagal memuat profil organisasi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await orgProfileApi.updateProfile(form);
      setEditing(false);
      await load();
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal memperbarui profil.');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Hapus profil organisasi ini?')) return;
    try {
      await orgProfileApi.deleteProfile();
      setProfile(null);
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal menghapus profil.');
    }
  };

  if (loading) {
    return (
      <div className="page-loading">
        <RefreshCw size={18} className="spin" /> Memuat…
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-loading">
        <ShieldAlert size={18} /> {error}
      </div>
    );
  }

  return (
    <main className="page">
      <div className="page-heading">
        <div>
          <button
            type="button"
            className="button button-outline button-sm"
            onClick={() => window.history.back()}
          >
            <ArrowLeft size={14} /> Kembali
          </button>
          <div className="eyebrow">Organisasi · Profil</div>
          <h1>Profil Organisasi</h1>
          <p>Kelola informasi profil organisasi Anda.</p>
        </div>
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {!profile ? (
        <div className="card">
          <div className="card-head"><h3>Profil Belum Tersedia</h3></div>
          <p className="cell-muted">Belum ada profil organisasi yang dibuat.</p>
        </div>
      ) : (
        <>
          <div className="detail-grid">
            <div className="detail-card">
              <h3>Informasi Organisasi</h3>
              <table className="detail-table">
                <tr><td>ID Organisasi</td><td>{profile.organizationId}</td></tr>
                <tr><td>Tipe Bisnis</td><td>{profile.businessType ?? '—'}</td></tr>
                <tr><td>NPWP</td><td>{profile.taxId ?? '—'}</td></tr>
                <tr><td>Telepon</td><td>{profile.phone ?? '—'}</td></tr>
                <tr><td>Alamat</td><td>{profile.address ?? '—'}</td></tr>
                <tr><td>Kota</td><td>{profile.city ?? '—'}</td></tr>
                <tr><td>Negara</td><td>{profile.country ?? '—'}</td></tr>
                <tr><td>Kode Pos</td><td>{profile.postalCode ?? '—'}</td></tr>
                <tr><td>Situs Web</td><td>{profile.website ?? '—'}</td></tr>
                <tr><td>Logo URL</td><td>{profile.logoUrl ?? '—'}</td></tr>
                <tr><td>Diperbarui oleh</td><td>{profile.updatedBy ?? '—'}</td></tr>
              </table>
            </div>

            <div className="detail-card">
              <h3>Aksi</h3>
              <div className="action-group">
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => setEditing(true)}
                >
                  <Edit3 size={14} /> Ubah Profil
                </button>
                <button
                  type="button"
                  className="button button-outline button-danger"
                  onClick={handleDelete}
                >
                  <Trash2 size={14} /> Hapus Profil
                </button>
              </div>
            </div>
          </div>

          {editing && (
            <div className="card">
              <div className="card-head"><h3>Ubah Profil Organisasi</h3></div>
              <form className="form" onSubmit={handleUpdate}>
                <label>
                  Tipe Bisnis
                  <input
                    value={form.businessType}
                    onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                    placeholder="Contoh: FARM, COOPERATIVE"
                  />
                </label>
                <label>
                  NPWP
                  <input
                    value={form.taxId}
                    onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                    placeholder="Contoh: 12.345.678.9-011.000"
                  />
                </label>
                <label>
                  Telepon
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Contoh: +62 812 3456 7890"
                  />
                </label>
                <label>
                  Alamat
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Contoh: Jl. Merdeka No. 1"
                  />
                </label>
                <label>
                  Kota
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Contoh: Jakarta"
                  />
                </label>
                <label>
                  Negara
                  <input
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    placeholder="Contoh: Indonesia"
                  />
                </label>
                <label>
                  Kode Pos
                  <input
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    placeholder="Contoh: 10110"
                  />
                </label>
                <label>
                  Situs Web
                  <input
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    placeholder="Contoh: https://example.com"
                  />
                </label>
                <label>
                  Logo URL
                  <input
                    value={form.logoUrl}
                    onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                    placeholder="Contoh: https://example.com/logo.png"
                  />
                </label>
                <button type="submit" className="button button-primary">Simpan</button>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => setEditing(false)}
                >
                  Batal
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </main>
  );
}




