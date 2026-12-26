'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Edit3,
  User,
} from 'lucide-react';
import { organizationsApi, type Organization } from './api';

const MEMBERSHIP_ROLE_LABELS: Record<string, string> = {
  OWNER: 'Pemilik',
  ADMIN: 'Admin',
  MEMBER: 'Anggota',
  VIEWER: 'Pengamat',
};

export default function OrganizationsPage() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    slug: '',
    description: '',
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    slug: '',
    description: '',
  });

  useEffect(() => {
    let active = true;
    organizationsApi.listOrganizations()
      .then((data) => {
        if (active) setOrgs(data);
        setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat organisasi.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await organizationsApi.createOrganization({
        name: createForm.name,
        slug: createForm.slug || undefined,
        description: createForm.description || undefined,
      });
      setShowCreate(false);
      setCreateForm({ name: '', slug: '', description: '' });
      const data = await organizationsApi.listOrganizations();
      setOrgs(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat organisasi.');
    }
  };

  const handleUpdate = async (id: string, e: React.FormEvent) => {
    e.preventDefault();
    try {
      await organizationsApi.updateOrganization(id, {
        name: editForm.name || undefined,
        slug: editForm.slug || undefined,
        description: editForm.description || undefined,
      });
      setEditingId(null);
      const data = await organizationsApi.listOrganizations();
      setOrgs(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui organisasi.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus organisasi ini?')) return;
    try {
      await organizationsApi.deleteOrganization(id);
      const data = await organizationsApi.listOrganizations();
      setOrgs(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus organisasi.');
    }
  };

  const handleEditClick = (org: Organization) => {
    setEditForm({
      name: org.name,
      slug: org.slug,
      description: org.description ?? '',
    });
    setEditingId(org.id);
  };

  const handleCancelEdit = () => setEditingId(null);

  if (loading) {
    return (
      <div className="org-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat organisasi…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="org-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="organizations-page">
      <section className="organizations-hero">
        <div className="hero-content">
          <h1>Organisasi</h1>
          <p>Kelola organisasi Anda di AgriMap AI.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreate(true)}
        >
          <Plus size={16} /> Buat Organisasi
        </button>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {orgs.length === 0 ? (
        <div className="org-empty-state">
          <Building2 size={48} className="mb-2 opacity-50" />
          <p>Belum ada organisasi. Buat organisasi pertama Anda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orgs.map((org) => (
            <article
              key={org.id}
              className={`org-card border rounded-lg p-4 ${editingId === org.id ? 'ring-2 ring-green-500' : ''}`}
            >
              {editingId === org.id ? (
                <form onSubmit={(e) => handleUpdate(org.id, e)} className="space-y-3">
                  <div className="form-group">
                    <label className="block text-sm font-medium mb-1">Nama</label>
                    <input
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full pl-3 py-2 border rounded-lg"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="block text-sm font-medium mb-1">Slug</label>
                    <input
                      value={editForm.slug}
                      onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                      className="w-full pl-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div className="form-group">
                    <label className="block text-sm font-medium mb-1">Deskripsi</label>
                    <textarea
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      rows={2}
                      className="w-full pl-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div className="flex gap-3 justify-end">
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Building2 size={20} className="text-green-600" />
                        <h3 className="font-semibold">{org.name}</h3>
                      </div>
                      <p className="text-sm text-gray-500 truncate">
                        {org.slug}
                      </p>
                      {org.description && (
                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                          {org.description}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        org.subscription?.status === 'ACTIVE'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {org.subscription?.plan ?? '-'}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-sm text-gray-500">
                    <User size={14} />
                    <span>{org.members?.length ?? 0} anggota</span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditClick(org)}
                      className="px-3 py-1.5 border rounded-lg text-sm hover:bg-gray-50"
                    >
                      <Edit3 size={14} /> Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(org.id)}
                      className="px-3 py-1.5 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50"
                    >
                      <Trash2 size={14} /> Hapus
                    </button>
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Buat Organisasi</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Nama Organisasi</label>
                <input
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full pl-3 py-2 border rounded-lg"
                  required
                />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Slug (opsional)</label>
                <input
                  value={createForm.slug}
                  onChange={(e) => setCreateForm({ ...createForm, slug: e.target.value })}
                  className="w-full pl-3 py-2 border rounded-lg"
                  placeholder="contoh: green-valley-farms"
                />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Deskripsi (opsional)</label>
                <textarea
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  rows={2}
                  className="w-full pl-3 py-2 border rounded-lg"
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Batal
                </button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                  Buat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}




