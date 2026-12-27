'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  LogOut,
  MapPin,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

const ShopLocationPicker = dynamic(() => import('@/components/maps/ShopLocationPicker'), {
  ssr: false,
  loading: () => <div className="skeleton h-[220px] w-full rounded-xl" />,
});
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { SHOP_CATEGORIES } from '@/lib/utils';

type AdminTab = 'shopkeepers' | 'shops' | 'requests';

interface ShopRow {
  id: string;
  owner_id: string;
  name: string;
  category: string;
  area: string;
  city: string;
  phone: string;
  address?: string;
  pincode?: string;
  opening_hours?: string;
  latitude?: number;
  longitude?: number;
  is_approved: boolean;
  created_at?: string;
}

interface AdminShopkeeperRow {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
  shop: ShopRow | null;
}

interface StoreRequestRow {
  id: string;
  owner_name: string;
  shop_name: string;
  email: string;
  phone: string;
  category: string;
  address: string;
  area: string;
  city: string;
  pincode: string;
  opening_hours: string;
  notes?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

const EMPTY_FORM = {
  fullName: '',
  email: '',
  password: '',
  phone: '',
  shopName: '',
  category: SHOP_CATEGORIES[0] as string,
  address: '',
  area: '',
  city: 'Chennai',
  pincode: '600001',
  openingHours: '8:00 AM – 9:30 PM',
  latitude: 13.0418,
  longitude: 80.2341,
};

const EMPTY_SHOP_FORM = {
  shopName: '',
  category: SHOP_CATEGORIES[0] as string,
  address: '',
  area: '',
  city: 'Chennai',
  pincode: '600001',
  phone: '',
  openingHours: '8:00 AM – 9:30 PM',
  latitude: 13.0418,
  longitude: 80.2341,
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>('shopkeepers');
  const [shopkeepers, setShopkeepers] = useState<AdminShopkeeperRow[]>([]);
  const [shops, setShops] = useState<ShopRow[]>([]);
  const [requests, setRequests] = useState<StoreRequestRow[]>([]);
  const [migrationMissing, setMigrationMissing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [shopForm, setShopForm] = useState(EMPTY_SHOP_FORM);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);

  // Confirmation modals
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [confirmShopCreateOpen, setConfirmShopCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'shopkeeper'; id: string; label: string; email: string }
    | { kind: 'shop'; id: string; label: string }
    | null
  >(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [approveTarget, setApproveTarget] = useState<StoreRequestRow | null>(null);
  const [approvePassword, setApprovePassword] = useState('');
  const [rejectTarget, setRejectTarget] = useState<StoreRequestRow | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/shopkeepers', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          router.push('/admin/login');
          return;
        }
        setError(data.error || 'Failed to load admin data.');
        return;
      }
      setShopkeepers(data.shopkeepers || []);
      setShops(data.shops || []);
      setRequests(data.requests || []);
      setMigrationMissing(Boolean(data.requestsMigrationMissing));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConfirmedCreateShopkeeper = async () => {
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch('/api/admin/shopkeepers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_shopkeeper',
          ...(pendingRequestId ? { requestId: pendingRequestId } : {}),
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create shopkeeper account.');
      } else {
        setSuccessMsg(`Created shopkeeper "${form.fullName}" and shop "${form.shopName}".`);
        setForm(EMPTY_FORM);
        setPendingRequestId(null);
        await loadData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setBusy(false);
      setConfirmCreateOpen(false);
    }
  };

  const handleConfirmedCreateShop = async () => {
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch('/api/admin/shopkeepers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_shop', ...shopForm }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create shop.');
      } else {
        setSuccessMsg(`Added new shop "${shopForm.shopName}".`);
        setShopForm(EMPTY_SHOP_FORM);
        await loadData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setBusy(false);
      setConfirmShopCreateOpen(false);
    }
  };

  const handleConfirmedDelete = async () => {
    if (!deleteTarget || deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      const payload =
        deleteTarget.kind === 'shopkeeper'
          ? { userId: deleteTarget.id, confirmText: 'DELETE' }
          : { shopId: deleteTarget.id, confirmText: 'DELETE' };
      const res = await fetch('/api/admin/shopkeepers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to delete record.');
      } else {
        setSuccessMsg(`Removed "${deleteTarget.label}".`);
        await loadData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setBusy(false);
      setDeleteTarget(null);
      setDeleteConfirmText('');
    }
  };

  const handleApproveRequest = async () => {
    if (!approveTarget || approvePassword.length < 8) return;
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch('/api/admin/shopkeepers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_shopkeeper',
          requestId: approveTarget.id,
          fullName: approveTarget.owner_name,
          email: approveTarget.email,
          password: approvePassword,
          phone: approveTarget.phone,
          shopName: approveTarget.shop_name,
          category: approveTarget.category,
          address: approveTarget.address,
          area: approveTarget.area,
          city: approveTarget.city,
          pincode: approveTarget.pincode,
          openingHours: approveTarget.opening_hours,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to approve request.');
      } else {
        setSuccessMsg(
          `Approved request: created account for ${approveTarget.email} and shop "${approveTarget.shop_name}".`
        );
        await loadData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setBusy(false);
      setApproveTarget(null);
      setApprovePassword('');
    }
  };

  const handleRejectRequest = async () => {
    if (!rejectTarget) return;
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch('/api/admin/shopkeepers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject_request', requestId: rejectTarget.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to reject request.');
      } else {
        setSuccessMsg(`Rejected request from "${rejectTarget.shop_name}".`);
        await loadData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setBusy(false);
      setRejectTarget(null);
    }
  };

  const handleSignOut = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      if (supabase) await supabase.auth.signOut();
    } catch {
      // Ignore
    }
    window.location.assign('/admin/login');
  };

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="glass-nav sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="shrink-0">
              <NearSaveLogo compact />
            </Link>
            <span className="badge hidden sm:inline-flex gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin Control
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadData()}
              className="btn-secondary min-h-0 py-2 px-3 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="btn-secondary min-h-0 py-2 px-3 text-xs"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Admin Management Console</h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Manage shopkeeper accounts, available shops, and incoming registration requests. All destructive actions require typing <code className="font-mono">DELETE</code>.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 shrink-0">
            {(
              [
                { key: 'shopkeepers', label: `Shopkeepers (${shopkeepers.length})`, icon: Users },
                { key: 'shops', label: `Shops (${shops.length})`, icon: Store },
                { key: 'requests', label: `Requests (${pendingCount})`, icon: ClipboardList },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    tab === item.key
                      ? 'bg-[var(--primary)] text-[var(--btn-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] px-4 py-3 text-sm text-[var(--text)] flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--primary)]" />
            <span>{successMsg}</span>
          </div>
        )}
        {migrationMissing && (
          <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Run <code>supabase/migrations/004_store_requests.sql</code> in Supabase SQL Editor to enable incoming shopkeeper requests from <code>/contact-admin</code>.
            </span>
          </div>
        )}

        {/* TAB 1: SHOPKEEPERS */}
        {tab === 'shopkeepers' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 card-surface p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-[var(--primary)]" />
                  <h2 className="text-base font-bold text-[var(--text)]">
                    {pendingRequestId ? 'Review & Create Account' : 'Create Shopkeeper Account'}
                  </h2>
                </div>
                {pendingRequestId && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingRequestId(null);
                      setForm(EMPTY_FORM);
                    }}
                    className="text-xs font-semibold text-[var(--text-muted)] hover:text-red-500"
                  >
                    Cancel Review
                  </button>
                )}
              </div>
              {pendingRequestId && (
                <div className="mb-3 rounded-lg border border-[var(--primary)]/40 bg-[var(--surface-hover)] px-3 py-2 text-xs text-[var(--text)]">
                  Reviewing request for <strong>{form.shopName}</strong>. Set an initial password and lock the exact <strong>map location</strong> below before creating.
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setError('');
                  if (form.password.length < 8) {
                    setError('Password must be at least 8 characters.');
                    return;
                  }
                  setConfirmCreateOpen(true);
                }}
                className="space-y-3"
              >
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Shopkeeper Full Name *"
                  className="input-field"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Email *"
                    className="input-field"
                  />
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Phone"
                    className="input-field"
                  />
                </div>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Initial Password (min 8 chars) *"
                  className="input-field"
                />
                <input
                  required
                  value={form.shopName}
                  onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                  placeholder="Shop Name *"
                  className="input-field"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="input-field"
                  >
                    {SHOP_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    placeholder="Area"
                    className="input-field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="input-field" />
                  <input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="PIN Code" className="input-field" />
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2">
                  <p className="text-xs font-semibold text-[var(--text)] flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" /> Fixed Shop Location (Admin Only)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="any"
                      value={form.latitude}
                      onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
                      placeholder="Latitude"
                      className="input-field font-mono text-xs"
                    />
                    <input
                      type="number"
                      step="any"
                      value={form.longitude}
                      onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
                      placeholder="Longitude"
                      className="input-field font-mono text-xs"
                    />
                  </div>
                  <ShopLocationPicker
                    latitude={form.latitude}
                    longitude={form.longitude}
                    onChange={(lat, lng) => setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))}
                    height="220px"
                  />
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Pan, zoom, click, or drag the pin to lock this shop&apos;s permanent location.
                  </p>
                </div>
                <button type="submit" className="btn-primary w-full">
                  <UserPlus className="h-4 w-4" /> Review & Create Account
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 card-surface p-6 min-w-0">
              <h2 className="text-base font-bold text-[var(--text)] mb-4">
                Active Shopkeepers ({shopkeepers.length})
              </h2>
              {loading ? (
                <p className="py-10 text-center text-sm text-[var(--text-muted)]">Loading...</p>
              ) : shopkeepers.length === 0 ? (
                <p className="py-10 text-center text-sm text-[var(--text-muted)]">
                  No shopkeeper accounts yet. Create one on the left or approve a pending request.
                </p>
              ) : (
                <div className="space-y-3">
                  {shopkeepers.map((row) => {
                    const isOpen = expandedId === `sk-${row.id}`;
                    return (
                      <div key={row.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] overflow-hidden">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4">
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">{row.fullName}</p>
                            <p className="text-xs text-[var(--text-muted)] truncate">{row.email}</p>
                            {row.shop && (
                              <p className="mt-1 text-xs font-medium text-[var(--primary)] truncate">
                                {row.shop.name} · {row.shop.category} · {row.shop.area}, {row.shop.city}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setExpandedId(isOpen ? null : `sk-${row.id}`)}
                              className="btn-secondary min-h-0 py-2 px-3 text-xs"
                            >
                              <span>{isOpen ? 'Hide' : 'Details'}</span>
                              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteTarget({
                                  kind: 'shopkeeper',
                                  id: row.id,
                                  label: row.fullName,
                                  email: row.email,
                                });
                                setDeleteConfirmText('');
                              }}
                              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-400/50 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500 hover:text-white transition"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Remove Account
                            </button>
                          </div>
                        </div>

                        {isOpen && (
                          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-xs grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                            <div><span className="text-[var(--text-muted)]">Phone:</span> <strong className="ml-1">{row.phone || row.shop?.phone || '—'}</strong></div>
                            <div><span className="text-[var(--text-muted)]">Account Created:</span> <strong className="ml-1">{row.createdAt ? new Date(row.createdAt).toLocaleDateString('en-IN') : '—'}</strong></div>
                            {row.shop ? (
                              <>
                                <div><span className="text-[var(--text-muted)]">Shop Name:</span> <strong className="ml-1">{row.shop.name}</strong></div>
                                <div><span className="text-[var(--text-muted)]">Category:</span> <strong className="ml-1">{row.shop.category}</strong></div>
                                <div className="sm:col-span-2"><span className="text-[var(--text-muted)]">Address:</span> <strong className="ml-1">{row.shop.address || `${row.shop.area}, ${row.shop.city}`}</strong></div>
                                <div><span className="text-[var(--text-muted)]">Area / City:</span> <strong className="ml-1">{row.shop.area}, {row.shop.city}</strong></div>
                                <div><span className="text-[var(--text-muted)]">PIN Code:</span> <strong className="ml-1 font-mono">{row.shop.pincode || '—'}</strong></div>
                                <div><span className="text-[var(--text-muted)]">Opening Hours:</span> <strong className="ml-1">{row.shop.opening_hours || '—'}</strong></div>
                                <div><span className="text-[var(--text-muted)]">Status:</span> <strong className="ml-1 text-[var(--primary)]">{row.shop.is_approved ? 'Approved' : 'Pending'}</strong></div>
                                {row.shop.latitude != null && row.shop.longitude != null && (
                                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)]">
                                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                      GPS: {row.shop.latitude}, {row.shop.longitude}
                                    </span>
                                    <a
                                      href={`https://www.google.com/maps?q=${row.shop.latitude},${row.shop.longitude}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline"
                                    >
                                      View on Google Maps <ExternalLink className="h-3 w-3" />
                                    </a>
                                  </div>
                                )}
                              </>
                            ) : (
                              <div className="sm:col-span-2 text-[var(--text-muted)]">No shop linked to this account yet.</div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SHOPS */}
        {tab === 'shops' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 card-surface p-6">
              <div className="flex items-center gap-2 mb-4">
                <PlusCircle className="h-5 w-5 text-[var(--primary)]" />
                <h2 className="text-base font-bold text-[var(--text)]">Add New Shop</h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setConfirmShopCreateOpen(true);
                }}
                className="space-y-3"
              >
                <input required value={shopForm.shopName} onChange={(e) => setShopForm({ ...shopForm, shopName: e.target.value })} placeholder="Shop Name *" className="input-field" />
                <select value={shopForm.category} onChange={(e) => setShopForm({ ...shopForm, category: e.target.value })} className="input-field">
                  {SHOP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input value={shopForm.address} onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })} placeholder="Street Address" className="input-field" />
                <div className="grid grid-cols-2 gap-3">
                  <input value={shopForm.area} onChange={(e) => setShopForm({ ...shopForm, area: e.target.value })} placeholder="Area" className="input-field" />
                  <input value={shopForm.city} onChange={(e) => setShopForm({ ...shopForm, city: e.target.value })} placeholder="City" className="input-field" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input value={shopForm.phone} onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })} placeholder="Phone" className="input-field" />
                  <input value={shopForm.pincode} onChange={(e) => setShopForm({ ...shopForm, pincode: e.target.value })} placeholder="PIN Code" className="input-field" />
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2">
                  <p className="text-xs font-semibold text-[var(--text)] flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" /> Fixed Shop Location (Admin Only)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="any"
                      value={shopForm.latitude}
                      onChange={(e) => setShopForm({ ...shopForm, latitude: Number(e.target.value) })}
                      placeholder="Latitude"
                      className="input-field font-mono text-xs"
                    />
                    <input
                      type="number"
                      step="any"
                      value={shopForm.longitude}
                      onChange={(e) => setShopForm({ ...shopForm, longitude: Number(e.target.value) })}
                      placeholder="Longitude"
                      className="input-field font-mono text-xs"
                    />
                  </div>
                  <ShopLocationPicker
                    latitude={shopForm.latitude}
                    longitude={shopForm.longitude}
                    onChange={(lat, lng) => setShopForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))}
                    height="220px"
                  />
                </div>
                <button type="submit" className="btn-primary w-full">
                  <Store className="h-4 w-4" /> Review & Add Shop
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 card-surface p-6 min-w-0">
              <h2 className="text-base font-bold text-[var(--text)] mb-4">
                Available Shops ({shops.length})
              </h2>
              {loading ? (
                <p className="py-10 text-center text-sm text-[var(--text-muted)]">Loading...</p>
              ) : shops.length === 0 ? (
                <p className="py-10 text-center text-sm text-[var(--text-muted)]">
                  No shops in database yet. Add a shop on the left.
                </p>
              ) : (
                <div className="space-y-3">
                  {shops.map((shop) => {
                    const isOpen = expandedId === `sh-${shop.id}`;
                    return (
                      <div key={shop.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] overflow-hidden">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4">
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">{shop.name}</p>
                            <p className="text-xs text-[var(--text-muted)] truncate">
                              {shop.category} · {shop.area}, {shop.city} {shop.pincode ? `· ${shop.pincode}` : ''}
                            </p>
                            {shop.phone && <p className="text-xs text-[var(--primary)] mt-0.5">{shop.phone}</p>}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setExpandedId(isOpen ? null : `sh-${shop.id}`)}
                              className="btn-secondary min-h-0 py-2 px-3 text-xs"
                            >
                              <span>{isOpen ? 'Hide' : 'Details'}</span>
                              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteTarget({ kind: 'shop', id: shop.id, label: shop.name });
                                setDeleteConfirmText('');
                              }}
                              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-400/50 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500 hover:text-white transition"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Remove Shop
                            </button>
                          </div>
                        </div>

                        {isOpen && (
                          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-xs grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                            <div className="sm:col-span-2"><span className="text-[var(--text-muted)]">Address:</span> <strong className="ml-1">{shop.address || `${shop.area}, ${shop.city}`}</strong></div>
                            <div><span className="text-[var(--text-muted)]">Opening Hours:</span> <strong className="ml-1">{shop.opening_hours || '—'}</strong></div>
                            <div><span className="text-[var(--text-muted)]">Status:</span> <strong className="ml-1 text-[var(--primary)]">{shop.is_approved ? 'Approved' : 'Pending'}</strong></div>
                            <div><span className="text-[var(--text-muted)]">PIN Code:</span> <strong className="ml-1 font-mono">{shop.pincode || '—'}</strong></div>
                            <div><span className="text-[var(--text-muted)]">Phone:</span> <strong className="ml-1">{shop.phone || '—'}</strong></div>
                            {shop.latitude != null && shop.longitude != null && (
                              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)]">
                                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                  GPS: {shop.latitude}, {shop.longitude}
                                </span>
                                <a
                                  href={`https://www.google.com/maps?q=${shop.latitude},${shop.longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline"
                                >
                                  View on Google Maps <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: STORE REQUESTS */}
        {tab === 'requests' && (
          <div className="card-surface p-6">
            <h2 className="text-base font-bold text-[var(--text)] mb-4">
              Incoming Shopkeeper Requests ({requests.length})
            </h2>
            {loading ? (
              <p className="py-10 text-center text-sm text-[var(--text-muted)]">Loading...</p>
            ) : requests.length === 0 ? (
              <p className="py-10 text-center text-sm text-[var(--text-muted)]">
                No store requests submitted yet. Requests from <code>/contact-admin</code> appear here automatically.
              </p>
            ) : (
              <div className="space-y-3">
                {requests.map((req) => {
                  const isOpen = expandedId === `rq-${req.id}`;
                  return (
                    <div key={req.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] overflow-hidden">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-4">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-sm">{req.shop_name}</p>
                            <span className="badge text-[10px] py-0.5 px-2 uppercase">
                              {req.status}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-muted)]">
                            {req.owner_name} · {req.email} · {req.phone}
                          </p>
                          <p className="text-xs text-[var(--primary)]">
                            {req.category} · {req.area}, {req.city} ({req.pincode})
                          </p>
                          {req.notes && <p className="text-xs italic text-[var(--text-muted)]">&ldquo;{req.notes}&rdquo;</p>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : `rq-${req.id}`)}
                            className="btn-secondary min-h-0 py-2 px-3 text-xs"
                          >
                            <span>{isOpen ? 'Hide' : 'Details'}</span>
                            <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                          </button>
                          {req.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setForm({
                                    fullName: req.owner_name,
                                    email: req.email,
                                    password: '',
                                    phone: req.phone,
                                    shopName: req.shop_name,
                                    category: req.category,
                                    address: req.address,
                                    area: req.area,
                                    city: req.city,
                                    pincode: req.pincode,
                                    openingHours: req.opening_hours,
                                    latitude: 13.0418,
                                    longitude: 80.2341,
                                  });
                                  setPendingRequestId(req.id);
                                  setTab('shopkeepers');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="btn-primary min-h-0 py-2 px-4 text-xs"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Review & Create
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectTarget(req)}
                                className="btn-secondary min-h-0 py-2 px-3 text-xs text-red-600 dark:text-red-300"
                              >
                                <X className="h-3.5 w-3.5" /> Reject
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {isOpen && (
                        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-xs grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                          <div><span className="text-[var(--text-muted)]">Owner Name:</span> <strong className="ml-1">{req.owner_name}</strong></div>
                          <div><span className="text-[var(--text-muted)]">Status:</span> <strong className="ml-1 uppercase text-[var(--primary)]">{req.status}</strong></div>
                          <div><span className="text-[var(--text-muted)]">Email:</span> <strong className="ml-1">{req.email}</strong></div>
                          <div><span className="text-[var(--text-muted)]">Phone:</span> <strong className="ml-1">{req.phone}</strong></div>
                          <div className="sm:col-span-2"><span className="text-[var(--text-muted)]">Full Address:</span> <strong className="ml-1">{req.address}</strong></div>
                          <div><span className="text-[var(--text-muted)]">Area / City:</span> <strong className="ml-1">{req.area}, {req.city}</strong></div>
                          <div><span className="text-[var(--text-muted)]">PIN Code:</span> <strong className="ml-1 font-mono">{req.pincode}</strong></div>
                          <div><span className="text-[var(--text-muted)]">Opening Hours:</span> <strong className="ml-1">{req.opening_hours}</strong></div>
                          <div><span className="text-[var(--text-muted)]">Submitted On:</span> <strong className="ml-1">{req.created_at ? new Date(req.created_at).toLocaleString('en-IN') : '—'}</strong></div>
                          {req.notes && (
                            <div className="sm:col-span-2 pt-1.5 border-t border-[var(--border)]">
                              <span className="text-[var(--text-muted)]">Notes:</span> <span className="ml-1 italic">{req.notes}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Confirm Create Shopkeeper Modal */}
      {confirmCreateOpen && (
        <Modal onClose={() => setConfirmCreateOpen(false)} title="Confirm Account Creation">
          <p className="text-xs text-[var(--text-muted)]">Create this live shopkeeper account and linked shop?</p>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-xs space-y-1">
            <p><strong>Name:</strong> {form.fullName}</p>
            <p><strong>Email:</strong> {form.email}</p>
            <p><strong>Shop:</strong> {form.shopName} ({form.category})</p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setConfirmCreateOpen(false)} className="btn-secondary min-h-0 py-2 px-4 text-xs">Cancel</button>
            <button type="button" disabled={busy} onClick={() => void handleConfirmedCreateShopkeeper()} className="btn-primary min-h-0 py-2 px-4 text-xs">
              {busy ? 'Creating...' : 'Yes, Create'}
            </button>
          </div>
        </Modal>
      )}

      {/* Confirm Add Shop Modal */}
      {confirmShopCreateOpen && (
        <Modal onClose={() => setConfirmShopCreateOpen(false)} title="Confirm Add Shop">
          <p className="text-xs text-[var(--text-muted)]">Add <strong>{shopForm.shopName}</strong> ({shopForm.category}) to live shops?</p>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setConfirmShopCreateOpen(false)} className="btn-secondary min-h-0 py-2 px-4 text-xs">Cancel</button>
            <button type="button" disabled={busy} onClick={() => void handleConfirmedCreateShop()} className="btn-primary min-h-0 py-2 px-4 text-xs">
              {busy ? 'Adding...' : 'Yes, Add Shop'}
            </button>
          </div>
        </Modal>
      )}

      {/* Confirm Approve Request Modal */}
      {approveTarget && (
        <Modal onClose={() => setApproveTarget(null)} title="Approve Store Request">
          <p className="text-xs text-[var(--text-muted)]">
            Set an initial password (min 8 chars) to create account for <strong>{approveTarget.email}</strong> and publish <strong>{approveTarget.shop_name}</strong>.
          </p>
          <input
            type="password"
            minLength={8}
            value={approvePassword}
            onChange={(e) => setApprovePassword(e.target.value)}
            placeholder="Initial password (min 8 chars)"
            className="input-field"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setApproveTarget(null)} className="btn-secondary min-h-0 py-2 px-4 text-xs">Cancel</button>
            <button type="button" disabled={busy || approvePassword.length < 8} onClick={() => void handleApproveRequest()} className="btn-primary min-h-0 py-2 px-4 text-xs">
              {busy ? 'Approving...' : 'Approve & Create'}
            </button>
          </div>
        </Modal>
      )}

      {/* Confirm Reject Request Modal */}
      {rejectTarget && (
        <Modal onClose={() => setRejectTarget(null)} title="Reject Store Request">
          <p className="text-xs text-[var(--text-muted)]">
            Are you sure you want to reject the request from <strong>{rejectTarget.shop_name}</strong>?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRejectTarget(null)} className="btn-secondary min-h-0 py-2 px-4 text-xs">Cancel</button>
            <button type="button" disabled={busy} onClick={() => void handleRejectRequest()} className="inline-flex rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700">
              {busy ? 'Rejecting...' : 'Yes, Reject'}
            </button>
          </div>
        </Modal>
      )}

      {/* High-Friction DELETE Confirmation Modal */}
      {deleteTarget && (
        <Modal onClose={() => setDeleteTarget(null)} title="Confirm Permanent Removal" danger>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            This will permanently delete <strong className="text-[var(--text)]">{deleteTarget.label}</strong>
            {deleteTarget.kind === 'shopkeeper' ? ` (${deleteTarget.email}) and their linked shop` : ''}. This cannot be undone.
          </p>
          <div>
            <label className="text-xs font-semibold">
              Type <code className="rounded bg-red-500/15 px-1.5 py-0.5 font-mono text-red-600 dark:text-red-300">DELETE</code> to confirm:
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE"
              className="input-field mt-1.5 font-mono"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDeleteTarget(null)} className="btn-secondary min-h-0 py-2 px-4 text-xs">Cancel</button>
            <button
              type="button"
              disabled={busy || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
              onClick={() => void handleConfirmedDelete()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 className="h-3.5 w-3.5" /> {busy ? 'Removing...' : 'Permanently Remove'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({
  title,
  danger = false,
  onClose,
  children,
}: {
  title: string;
  danger?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className={`card-surface w-full max-w-md p-6 space-y-4 ${danger ? 'border-red-400/60' : ''}`}>
        <div className="flex items-start justify-between gap-3">
          <h3 className={`text-base font-bold ${danger ? 'text-red-600 dark:text-red-400' : 'text-[var(--text)]'}`}>
            {title}
          </h3>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text)]">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
