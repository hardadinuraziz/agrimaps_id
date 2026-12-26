'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  ShieldAlert,
  User,
  Mail,
  Badge,
} from 'lucide-react';
import { usersApi, type User as UserType } from './api';

export default function UsersPage() {
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');

  useEffect(() => {
    let active = true;
    usersApi.getMe()
      .then((data) => {
        if (active) {
          setUser(data);
          setName(data.name ?? '');
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat profil.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const data = await usersApi.updateMe({ name: name || undefined });
      setUser(data);
      alert('Profil berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="user-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat profil…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="user-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="user-empty">
        <AlertTriangle size={24} />
        <p>Profil tidak tersedia.</p>
      </div>
    );
  }

  return (
    <main className="users-page">
      <section className="users-hero">
        <div className="hero-content">
          <h1>Profil Anda</h1>
          <p>Kelola informasi akun AgriMap AI.</p>
        </div>
      </section>

      <section className="users-profile">
        <div className="profile-card">
          <div className="profile-avatar">
            <User size={48} className="text-gray-400" />
          </div>
          <div className="profile-info">
            <h2>{user.name ?? 'Tanpa Nama'}</h2>
            <p className="text-gray-600">{user.email}</p>
            <div className="profile-meta mt-3 flex items-center gap-3 text-sm text-gray-500">
              <Badge size={14} />
              <span>{user.role}</span>
              <Mail size={14} />
              <span>ID: {user.id}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleUpdate} className="profile-form space-y-3">
          <div className="form-group">
            <label className="block text-sm font-medium mb-1">Nama Lengkap</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full pl-3 py-2 border rounded-lg"
              placeholder="Masukkan nama lengkap"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? (
              <span>
                <RefreshCw size={16} className="spin" /> Menyimpan…
              </span>
            ) : (
              <span>
                <CheckCircle size={16} /> Simpan Perubahan
              </span>
            )}
          </button>
        </form>
      </section>
    </main>
  );
}




