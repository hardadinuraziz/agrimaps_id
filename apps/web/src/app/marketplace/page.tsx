'use client';

import { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Plus,
  Search,
  MapPin,
  Package,
  Trash2,
  Edit3,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Listing = {
  id: string;
  organizationId: string;
  sellerId: string;
  title: string;
  description?: string | null;
  category: string;
  quantity?: number | string | null;
  unit?: string | null;
  price: number | string;
  currency: string;
  location?: string | null;
  status: string;
  images?: any;
  createdAt: string;
};

const CATEGORIES = [
  { value: 'SEED', label: 'Seed', icon: '🌱' },
  { value: 'FERTILIZER', label: 'Fertilizer', icon: '💊' },
  { value: 'PESTICIDE', label: 'Pesticide', icon: '🧪' },
  { value: 'EQUIPMENT', label: 'Equipment', icon: '🚜' },
  { value: 'PRODUCE', label: 'Produce', icon: '🥬' },
  { value: 'SERVICE', label: 'Service', icon: '🔧' },
  { value: 'LAND_LEASE', label: 'Land Lease', icon: '🏞️' },
];

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-800',
  ACTIVE: 'bg-green-100 text-green-800',
  PAUSED: 'bg-yellow-100 text-yellow-800',
  SOLD: 'bg-blue-100 text-blue-800',
  ARCHIVED: 'bg-gray-100 text-gray-600',
};

export default function MarketplacePage() {
  const [orgId, setOrgId] = useState<string>('');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({
    sellerId: '',
    title: '',
    description: '',
    category: 'SEED' as const,
    quantity: '',
    unit: '',
    price: '',
    currency: 'IDR',
    location: '',
    status: 'DRAFT' as const,
  });
  const [showStats, setShowStats] = useState(false);
  const [stats, setStats] = useState<{ total: number; byStatus: Record<string, number>; byCategory: Record<string, number> } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('agri_org_id');
    if (stored) setOrgId(stored);
  }, []);

  useEffect(() => {
    let active = true;

    if (!orgId) {
      setLoading(false);
      return;
    }

    const loadListings = async () => {
      try {
        setLoading(true);
        const data = await agricultureApi.listMarketplaceListings(
          orgId,
          category || undefined,
          status || undefined,
          search || undefined,
        );
        if (active) {
          setListings((data.listings ?? []) as Listing[]);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load listings.');
          setLoading(false);
        }
      }
    };

    loadListings();

    return () => { active = false; };
  }, [orgId, search, category, status]);

  const loadStats = async () => {
    try {
      const data = await agricultureApi.getMarketplaceStats(orgId);
      setStats(data as any);
    } catch (err) {
      // stats are optional
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !createForm.sellerId || !createForm.title) return;

    try {
      await agricultureApi.createMarketplaceListing({
        organizationId: orgId,
        sellerId: createForm.sellerId,
        title: createForm.title,
        description: createForm.description || undefined,
        category: createForm.category,
        quantity: createForm.quantity ? Number(createForm.quantity) : undefined,
        unit: createForm.unit || undefined,
        price: Number(createForm.price) || 0,
        currency: createForm.currency,
        location: createForm.location || undefined,
        status: createForm.status,
      });
      setShowCreateForm(false);
      setCreateForm({
        sellerId: '', title: '', description: '', category: 'SEED',
        quantity: '', unit: '', price: '', currency: 'IDR', location: '', status: 'DRAFT',
      });
      const data = await agricultureApi.listMarketplaceListings(orgId);
      setListings((data.listings ?? []) as Listing[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create listing.');
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    if (!confirm('Yakin ingin menghapus listing ini?')) return;
    try {
      await agricultureApi.deleteMarketplaceListing(listingId);
      const data = await agricultureApi.listMarketplaceListings(orgId);
      setListings((data.listings ?? []) as Listing[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete listing.');
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: currency || 'IDR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  if (loading) {
    return (
      <div className="marketplace-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat marketplace…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="marketplace-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="marketplace-page">
      <section className="marketplace-hero">
        <div className="hero-content">
          <h1>Marketplace</h1>
          <p>Buy and sell agricultural products and services</p>
        </div>
        <div className="org-selector">
          <label>Organisasi:</label>
          <input
            type="text"
            placeholder="Masukkan ID organisasi"
            value={orgId}
            onChange={(e) => {
              setOrgId(e.target.value);
              localStorage.setItem('agri_org_id', e.target.value);
            }}
          />
        </div>
        <div className="page-actions">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            <Plus size={16} /> Buat Listing
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => { setShowStats(!showStats); if (!stats) loadStats(); }}
          >
            {stats ? 'Sembunyikan' : 'Tampilkan'} Statistik
          </button>
        </div>
      </section>

      {!orgId && (
        <div className="org-picker-note">
          <AlertTriangle size={16} /> Masukkan ID organisasi untuk memulai.
        </div>
      )}

      {orgId && stats && showStats && (
        <div className="marketplace-stats">
          <div className="stat-card">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Listings</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.byStatus.ACTIVE || 0}</div>
            <div className="stat-label">Aktif</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.byStatus.SOLD || 0}</div>
            <div className="stat-label">Terjual</div>
          </div>
        </div>
      )}

      {orgId && (
        <>
          <section className="filters mb-6 flex gap-3 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search size={18} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search listings…"
                  className="w-full pl-10 pr-3 py-2 border rounded-lg"
                />
              </div>
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.icon} {c.label}</option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="SOLD">Sold</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </section>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-red-800">{error}</p>
            </div>
          )}

          {listings.length === 0 ? (
            <div className="bg-gray-50 border rounded-lg p-8 text-center text-gray-500">
              <ShoppingBag size={48} className="mx-auto mb-2 opacity-50" />
              <p>No listings found. Create your first listing to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {listings.map((listing) => {
                const cat = CATEGORIES.find((c) => c.value === listing.category);
                return (
                  <article key={listing.id} className="bg-white border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-2xl">{cat?.icon ?? '📦'}</span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[listing.status] ?? 'bg-gray-100 text-gray-800'}`}
                      >
                        {listing.status}
                      </span>
                    </div>
                    <h3 className="font-semibold text-lg mb-1">{listing.title}</h3>
                    <p className="text-sm text-gray-600 mb-2 line-clamp-2">{listing.description}</p>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-green-600 font-bold">{formatPrice(Number(listing.price), listing.currency)}</span>
                      {listing.quantity && (
                        <span className="text-sm text-gray-500">{listing.quantity} {listing.unit}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <MapPin size={12} /> {listing.location ?? 'Location not specified'}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        className="btn btn-danger btn-small"
                        onClick={() => handleDeleteListing(listing.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Create Listing</h3>
            <form onSubmit={handleCreateListing} className="space-y-3">
              <div className="form-group">
                <label>Seller ID:</label>
                <input
                  type="text"
                  value={createForm.sellerId}
                  onChange={(e) => setCreateForm({ ...createForm, sellerId: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Title:</label>
                <input
                  type="text"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description:</label>
                <textarea
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="form-group">
                <label>Category:</label>
                <select
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value as any })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.icon} {c.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="form-group">
                  <label>Price:</label>
                  <input
                    type="number"
                    value={createForm.price}
                    onChange={(e) => setCreateForm({ ...createForm, price: e.target.value })}
                    step="0.01"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Quantity:</label>
                  <input
                    type="number"
                    value={createForm.quantity}
                    onChange={(e) => setCreateForm({ ...createForm, quantity: e.target.value })}
                    step="0.01"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="form-group">
                  <label>Unit:</label>
                  <input
                    type="text"
                    value={createForm.unit}
                    onChange={(e) => setCreateForm({ ...createForm, unit: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Currency:</label>
                  <input
                    type="text"
                    value={createForm.currency}
                    onChange={(e) => setCreateForm({ ...createForm, currency: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Location:</label>
                <input
                  type="text"
                  value={createForm.location}
                  onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Status:</label>
                <select
                  value={createForm.status}
                  onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="ACTIVE">Active</option>
                  <option value="PAUSED">Paused</option>
                  <option value="SOLD">Sold</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" className="px-4 py-2 border rounded-lg hover:bg-gray-50" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}




