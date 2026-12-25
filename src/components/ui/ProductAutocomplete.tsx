'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Package, Sparkles } from 'lucide-react';
import { tCategory } from '@/lib/i18n/ta';

export interface ProductSuggestion {
  barcode: string;
  name: string;
  brand: string;
  category: string;
  imageUrl: string;
  unit: string;
  source: 'local' | 'open_food_facts';
}

export function ProductAutocomplete({
  value,
  onChange,
  onSelect,
  localProducts = [],
}: {
  value: string;
  onChange: (val: string) => void;
  onSelect: (suggestion: ProductSuggestion) => void;
  localProducts?: ProductSuggestion[];
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<ProductSuggestion[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2 || !open) {
      setSuggestions([]);
      return;
    }

    const localMatches = localProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q.toLowerCase()) ||
          p.brand.toLowerCase().includes(q.toLowerCase())
      )
      .slice(0, 4);

    setSuggestions(localMatches);

    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        const remote: ProductSuggestion[] = data.results || [];
        const seen = new Set(localMatches.map((m) => m.name.toLowerCase()));
        const merged = [
          ...localMatches,
          ...remote.filter((r) => !seen.has(r.name.toLowerCase())),
        ].slice(0, 8);
        setSuggestions(merged);
      } catch {
        // keep local matches
      } finally {
        setLoading(false);
      }
    }, 380);

    return () => window.clearTimeout(timer);
  }, [value, open, localProducts]);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          required
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder="பொருள் பெயரைத் தட்டச்சு செய்யவும் (எ.கா. Lay's, Maggi, Britannia)..."
          className="input-field pr-9"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-brand-500" />
        )}
      </div>

      {open && value.trim().length >= 2 && (suggestions.length > 0 || loading) && (
        <div className="absolute left-0 right-0 z-50 mt-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1526] text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Sparkles className="h-3 w-3 text-brand-500" />
              பொருள் பரிந்துரைகள் (தேர்ந்தெடுத்து சரிபார்க்கவும்)
            </span>
            {loading && <span>தேடுகிறது...</span>}
          </div>

          <ul className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {suggestions.map((item, idx) => (
              <li key={`${item.barcode}-${idx}`}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-brand-50/70 dark:hover:bg-brand-900/25"
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-10 w-10 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 shrink-0">
                      <Package className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-navy-900 dark:text-white truncate font-latin">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.brand ? `${item.brand} · ` : ''}
                      {tCategory(item.category)} · {item.unit}
                      {item.barcode ? ` · ${item.barcode}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-brand-50 dark:bg-brand-500/20 px-2 py-0.5 text-[10px] font-semibold text-brand-700 dark:text-limeaccent-300">
                    {item.source === 'local' ? 'கடை இருப்பு' : 'Open Food Facts'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
