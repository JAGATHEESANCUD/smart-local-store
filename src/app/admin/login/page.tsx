'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, ShieldCheck } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isSupabaseConfigured()) {
      setError('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and anon key in .env.local.');
      return;
    }
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError('Supabase client is unavailable. Check NEXT_PUBLIC_SUPABASE_URL and anon key.');
        return;
      }
      const { data, error: signErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signErr) {
        setError(signErr.message);
        return;
      }
      if (!data.session) {
        setError('Login succeeded, but no session cookie was created.');
        return;
      }
      // Full navigation ensures fresh Supabase SSR auth cookies are sent to middleware.ts on HTTPS
      window.location.assign('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col items-center justify-center p-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="card-surface w-full max-w-md p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <NearSaveLogo />
          <div className="mt-4 inline-flex items-center gap-1.5 badge">
            <ShieldCheck className="h-3.5 w-3.5" /> High-Security Admin Console
          </div>
          <h1 className="mt-3 text-xl font-bold text-[var(--text)]">Admin Sign In</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Authorized administrators only. Accounts are verified server-side.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)]">Admin Email</label>
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@yourdomain.com"
              className="input-field mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)]">Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="input-field mt-1"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-400/50 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            <Lock className="h-4 w-4" />
            {busy ? 'Verifying...' : 'Sign In to Admin Dashboard'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[var(--text-muted)]">
          <Link href="/" className="hover:text-[var(--primary)]">
            ← Back to NearSave Home
          </Link>
        </p>
      </div>
    </div>
  );
}
