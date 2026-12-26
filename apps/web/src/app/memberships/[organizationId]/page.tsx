'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  User,
  UserCircle,
  ChevronDown,
} from 'lucide-react';
import { membershipsApi, type Membership } from '../api';

const ROLE_LABELS: Record<string, string> = {
  OWNER: 'Pemilik',
  ADMIN: 'Admin',
  MEMBER: 'Anggota',
  VIEWER: 'Pengamat',
};

type MembershipRole = 'ADMIN' | 'MEMBER' | 'VIEWER';

const ROLE_COLORS: Record<string, string> = {
  OWNER: 'bg-indigo-100 text-indigo-800',
  ADMIN: 'bg-blue-100 text-blue-800',
  MEMBER: 'bg-green-100 text-green-800',
  VIEWER: 'bg-gray-100 text-gray-600',
};

type PageProps = {
  params: { organizationId: string };
  searchParams: { [key: string]: string | string[] | undefined };
};

export default function OrganizationMembersPage({
  params,
}: PageProps) {
  const organizationId = params.organizationId;
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newMember, setNewMember] = useState<{ userId: string; role: 'ADMIN' | 'MEMBER' | 'VIEWER' }>({ userId: '', role: 'MEMBER' });
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<'ADMIN' | 'MEMBER' | 'VIEWER'>('MEMBER');

  useEffect(() => {
    let active = true;
    membershipsApi.listMemberships(organizationId)
      .then((data) => {
        if (active) {
          setMemberships(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat anggota.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [organizationId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await membershipsApi.createMembership(organizationId, {
        userId: newMember.userId,
        role: newMember.role,
      });
      setAddOpen(false);
      setNewMember({ userId: '', role: 'MEMBER' });
      await refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menambahkan anggota.');
    }
  };

  const handleRoleChange = async (userId: string, role: 'ADMIN' | 'MEMBER' | 'VIEWER') => {
    try {
      await membershipsApi.updateMembershipRole(organizationId, userId, { role });
      await refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengubah peran.');
    }
  };

  const handleRemove = async (userId: string) => {
    if (!window.confirm('Yakin ingin menghapus anggota ini dari organisasi?')) return;
    try {
      await membershipsApi.removeMembership(organizationId, userId);
      await refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus anggota.');
    }
  };

  const refresh = async () => {
    const data = await membershipsApi.listMemberships(organizationId);
    setMemberships(data);
  };

  if (loading) {
    return (
      <div className="members-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat anggota…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="members-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="members-page">
      <section className="members-hero">
        <div className="hero-content">
          <h1>Anggota Organisasi</h1>
          <p>Kelola anggota dan peran dalam organisasi ini.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setAddOpen(true)}
        >
          <Plus size={16} /> Tambah Anggota
        </button>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {memberships.length === 0 ? (
        <div className="members-empty-state">
          <UserCircle size={48} className="mb-2 opacity-50" />
          <p>Belum ada anggota dalam organisasi ini.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Pengguna</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Email</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Peran</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {memberships.map((m) => (
                <tr key={`${m.organizationId}:${m.userId}`} className="border-b hover:bg-gray-50">
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <UserCircle size={20} className="text-gray-400" />
                      <span className="font-medium">{m.user.name ?? '-'}</span>
                    </div>
                  </td>
                  <td className="py-3 text-sm text-gray-500">{m.user.email}</td>
                  <td className="py-3">
                    {editingUserId === m.userId ? (
                      <select
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as MembershipRole)}
                        className="pl-2 py-1 border rounded text-sm"
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="MEMBER">Anggota</option>
                        <option value="VIEWER">Pengamat</option>
                      </select>
                    ) : (
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[m.role] ?? 'bg-gray-100 text-gray-600'}`}
                      >
                        {ROLE_LABELS[m.role] ?? m.role}
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    {editingUserId === m.userId ? (
                      <div className="flex gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => handleRoleChange(m.userId, editRole)}
                          className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingUserId(null)}
                          className="px-3 py-1 border rounded text-sm hover:bg-gray-100"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUserId(m.userId);
                            setEditRole(m.role as MembershipRole);
                          }}
                          className="px-3 py-1 border rounded text-sm hover:bg-gray-100"
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemove(m.userId)}
                          className="px-3 py-1 border border-red-200 text-red-600 rounded text-sm hover:bg-red-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {addOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Tambah Anggota</h3>
            <form onSubmit={handleAdd} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">ID Pengguna</label>
                <input
                  value={newMember.userId}
                  onChange={(e) => setNewMember({ ...newMember, userId: e.target.value })}
                  className="w-full pl-3 py-2 border rounded-lg"
                  placeholder="Masukkan ID pengguna"
                  required
                />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Peran</label>
                <select
                  value={newMember.role}
                  onChange={(e) => setNewMember({ ...newMember, role: e.target.value as MembershipRole })}
                  className="w-full pl-3 py-2 border rounded-lg"
                >
                  <option value="ADMIN">Admin</option>
                  <option value="MEMBER">Anggota</option>
                  <option value="VIEWER">Pengamat</option>
                </select>
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Batal
                </button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                  Tambah
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}




