'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { SHOP_CATEGORIES } from '@/lib/utils';

interface AdminShopkeeperRow {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
  shop: {
    id: string;
    name: string;
    category: string;
    area: string;
    city: string;
    phone: string;
    is_approved: boolean;
  } | null;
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
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [rows, setRows] = useState<AdminShopkeeperRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  // Confirmation modals to prevent accidental clicks
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminShopkeeperRow | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadShopkeepers = useCallback(async () => {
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
        setError(data.error || 'Failed to load shopkeepers.');
        setRows([]);
      } else {
        setRows(data.shopkeepers || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadShopkeepers();
  }, [loadShopkeepers]);

  const handleOpenCreateConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setConfirmCreateOpen(true);
  };

  const handleConfirmedCreate = async () => {
    setCreating(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch('/api/admin/shopkeepers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create shopkeeper account.');
      } else {
        setSuccessMsg(`Created shopkeeper account for "${form.fullName}" (${form.email}).`);
        setForm(EMPTY_FORM);
        await loadShopkeepers();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setCreating(false);
      setConfirmCreateOpen(false);
    }
  };

  const handleConfirmedDelete = async () => {
    if (!deleteTarget) return;
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeleting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch('/api/admin/shopkeepers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: deleteTarget.id,
          confirmText: deleteConfirmText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to delete shopkeeper account.');
      } else {
        setSuccessMsg(`Removed shopkeeper account "${deleteTarget.email}".`);
        await loadShopkeepers();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
      setDeleteConfirmText('');
    }
  };

  const handleSignOut = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      if (supabase) await supabase.auth.signOut();
    } catch {
      // Ignore
    }
    router.push('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Header */}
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
              onClick={() => void loadShopkeepers()}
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
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Admin Shopkeeper Management</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Create or remove shopkeeper accounts securely. Every action requires explicit confirmation to prevent accidental changes.
          </p>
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Create Shopkeeper Form */}
          <div className="lg:col-span-5 card-surface p-6">
            <div className="flex items-center gap-2 mb-4">
              <UserPlus className="h-5 w-5 text-[var(--primary)]" />
              <h2 className="text-base font-bold text-[var(--text)]">Create New Shopkeeper</h2>
            </div>
            <form onSubmit={handleOpenCreateConfirm} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[var(--text-muted)]">Shopkeeper Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g. Ramesh Iyer"
                  className="input-field mt-1"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="shop@example.com"
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98400 00000"
                    className="input-field mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--text-muted)]">Initial Password (min 8 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                  className="input-field mt-1"
                />
              </div>
              <div className="pt-2 border-t border-[var(--border)]">
                <label className="text-xs font-semibold text-[var(--text-muted)]">Shop Name *</label>
                <input
                  required
                  value={form.shopName}
                  onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                  placeholder="e.g. Sri Murugan Mart"
                  className="input-field mt-1"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="input-field mt-1"
                  >
                    {SHOP_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">Area</label>
                  <input
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    placeholder="e.g. T. Nagar"
                    className="input-field mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">City</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">PIN Code</label>
                  <input
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    className="input-field mt-1"
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary w-full mt-2">
                <UserPlus className="h-4 w-4" /> Review & Create Account
              </button>
            </form>
          </div>

          {/* Shopkeepers List */}
          <div className="lg:col-span-7 card-surface p-6 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-[var(--primary)]" />
                <h2 className="text-base font-bold text-[var(--text)]">
                  Shopkeeper Accounts ({rows.length})
                </h2>
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-[var(--text-muted)]">Loading accounts...</div>
            ) : rows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] p-10 text-center text-sm text-[var(--text-muted)]">
                No shopkeeper accounts found. Create one using the form on the left.
              </div>
            ) : (
              <div className="space-y-3">
                {rows.map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[var(--text)] truncate">
                        {row.fullName}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">{row.email}</p>
                      {row.shop ? (
                        <p className="mt-1 text-xs font-medium text-[var(--primary)] truncate">
                          {row.shop.name} · {row.shop.category} · {row.shop.area}, {row.shop.city}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-[var(--text-muted)]">No shop linked</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(row);
                        setDeleteConfirmText('');
                      }}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-400/50 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500 hover:text-white transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove Account
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Intention Confirmation Modal: CREATE */}
      {confirmCreateOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="card-surface w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <UserPlus className="h-5 w-5 text-[var(--primary)]" />
                <h3 className="text-base font-bold text-[var(--text)]">
                  Confirm Account Creation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmCreateOpen(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Please confirm you intend to create a live shopkeeper account and store with the details below:
            </p>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-xs space-y-1">
              <p><strong>Name:</strong> {form.fullName}</p>
              <p><strong>Email:</strong> {form.email}</p>
              <p><strong>Shop:</strong> {form.shopName} ({form.category})</p>
              <p><strong>Location:</strong> {form.area || form.city}, {form.city}</p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCreateOpen(false)}
                className="btn-secondary min-h-0 py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={() => void handleConfirmedCreate()}
                className="btn-primary min-h-0 py-2 px-4 text-xs"
              >
                {creating ? 'Creating...' : 'Yes, Create Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Friction Confirmation Modal: DELETE */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="card-surface w-full max-w-md p-6 space-y-4 border-red-400/60">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="text-base font-bold">
                  Confirm Permanent Removal
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              This will permanently remove <strong className="text-[var(--text)]">{deleteTarget.fullName}</strong> ({deleteTarget.email}) and their linked shop. This action cannot be undone.
            </p>
            <div>
              <label className="text-xs font-semibold text-[var(--text)]">
                Type <code className="rounded bg-red-500/15 px-1.5 py-0.5 font-mono text-red-600 dark:text-red-300">DELETE</code> to confirm intention:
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
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn-secondary min-h-0 py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                onClick={() => void handleConfirmedDelete()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? 'Removing...' : 'Permanently Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
