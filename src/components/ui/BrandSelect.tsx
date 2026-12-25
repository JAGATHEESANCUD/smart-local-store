'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { BrandEntry, INDIAN_BRANDS_SEED } from '@/lib/indian-brands';
import { tCategory } from '@/lib/i18n/ta';

const CUSTOM_BRANDS_KEY = 'nearsave_custom_brands_v1';

export function BrandSelect({
  value,
  categoryFilter,
  onChange,
}: {
  value: string;
  categoryFilter?: string;
  onChange: (brandName: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filterByCategory, setFilterByCategory] = useState(false);
  const [customBrands, setCustomBrands] = useState<BrandEntry[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_BRANDS_KEY);
      if (raw) setCustomBrands(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const allBrands = useMemo(() => {
    const seen = new Set<string>();
    const combined: BrandEntry[] = [];
    for (const b of [...customBrands, ...INDIAN_BRANDS_SEED]) {
      const key = b.name.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(b);
      }
    }
    return combined;
  }, [customBrands]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allBrands
      .filter((b) => {
        if (filterByCategory && categoryFilter && b.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          b.name.toLowerCase().includes(q) ||
          (b.nameTa || '').toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [allBrands, query, filterByCategory, categoryFilter]);

  const exactMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allBrands.some((b) => b.name.toLowerCase() === q);
  }, [allBrands, query]);

  const addCustomBrand = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (!exactMatch) {
      const newBrand: BrandEntry = {
        id: `custom-${Date.now()}`,
        name: trimmed,
        category: categoryFilter || 'Pantry & Staples',
        isCustom: true,
      };
      const updated = [newBrand, ...customBrands];
      setCustomBrands(updated);
      try {
        localStorage.setItem(CUSTOM_BRANDS_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
    onChange(trimmed);
    setQuery('');
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[activeIndex]) {
        onChange(filtered[activeIndex].name);
        setOpen(false);
        setQuery('');
      } else if (query.trim()) {
        addCustomBrand(query);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setTimeout(() => inputRef.current?.focus(), 40);
        }}
        className="input-field flex items-center justify-between text-left"
      >
        <span className={value ? 'text-navy-900 dark:text-white font-medium' : 'text-slate-400'}>
          {value || 'பிராண்ட் தேர்ந்தெடுக்கவும்...'}
        </span>
        <div className="flex items-center gap-1">
          {value && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </div>
      </button>

      {open && (
        <div
          onKeyDown={handleKeyDown}
          className="absolute left-0 right-0 z-50 mt-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] shadow-2xl overflow-hidden"
        >
          <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="தமிழ் / English-இல் தேடுக (எ.கா. Amul, ஆவின், Lay's)..."
                className="w-full rounded-xl bg-slate-50 dark:bg-[#0D1526] border border-slate-200 dark:border-slate-700 pl-8 pr-3 py-2 text-xs text-navy-900 dark:text-slate-100 outline-none focus:border-brand-500"
              />
            </div>

            {categoryFilter && (
              <div className="flex items-center justify-between text-[11px]">
                <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filterByCategory}
                    onChange={(e) => setFilterByCategory(e.target.checked)}
                    className="accent-brand-600"
                  />
                  {tCategory(categoryFilter)} மட்டும்
                </label>
                <span className="text-slate-400">{allBrands.length} பிராண்டுகள்</span>
              </div>
            )}
          </div>

          <ul className="max-h-56 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800/70">
            {filtered.map((brand, idx) => {
              const selected = value.toLowerCase() === brand.name.toLowerCase();
              const highlighted = idx === activeIndex;
              return (
                <li key={brand.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(brand.name);
                      setQuery('');
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition ${
                      selected
                        ? 'bg-brand-50 dark:bg-brand-900/35 text-brand-700 dark:text-limeaccent-300'
                        : highlighted
                          ? 'bg-slate-50 dark:bg-slate-800/60 text-navy-900 dark:text-white'
                          : 'text-navy-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-100/80 dark:bg-brand-500/20 text-[11px] font-extrabold text-brand-700 dark:text-limeaccent-300 font-latin">
                        {brand.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold font-latin truncate">
                          {brand.name}
                          {brand.nameTa && (
                            <span className="ml-1.5 font-sans font-normal text-slate-500 dark:text-slate-400">
                              · {brand.nameTa}
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {tCategory(brand.category)}
                          {brand.isCustom ? ' · தனிப்பயன்' : ''}
                        </p>
                      </div>
                    </div>
                    {selected && <Check className="h-4 w-4 shrink-0 text-brand-600 dark:text-limeaccent-400" />}
                  </button>
                </li>
              );
            })}

            {query.trim() && !exactMatch && (
              <li>
                <button
                  type="button"
                  onClick={() => addCustomBrand(query)}
                  className="flex w-full items-center gap-2 px-3.5 py-3 text-left text-xs font-semibold text-brand-700 dark:text-limeaccent-300 bg-brand-50/50 dark:bg-brand-950/40 hover:bg-brand-100 dark:hover:bg-brand-900/40"
                >
                  <Plus className="h-4 w-4" />
                  &ldquo;{query.trim()}&rdquo; புதிய பிராண்டாகச் சேர்க்க
                </button>
              </li>
            )}

            {filtered.length === 0 && !query.trim() && (
              <li className="px-4 py-6 text-center text-xs text-slate-500">
                பிராண்ட் எதுவும் கிடைக்கவில்லை.
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
