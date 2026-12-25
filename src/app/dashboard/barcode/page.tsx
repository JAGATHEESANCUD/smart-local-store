'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Camera, CameraOff, CheckCircle2, ScanBarcode, Search } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { tCategory } from '@/lib/i18n/ta';

interface LookupResult {
  found: boolean;
  barcode?: string;
  message?: string;
  product?: {
    name: string;
    brand: string;
    category: string;
    imageUrl: string;
    unit: string;
    description: string;
  };
}

export default function BarcodeScannerPage() {
  const router = useRouter();
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  const lookupBarcode = async (code: string) => {
    const cleaned = code.trim();
    if (!cleaned) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(`/api/barcode/${encodeURIComponent(cleaned)}`);
      const data: LookupResult = await res.json();
      setResult(data);
    } catch {
      setResult({ found: false, barcode: cleaned, message: 'தரவுத் தேடல் தோல்வியடைந்தது. கைமுறையாக உள்ளிடவும்.' });
    } finally {
      setLoading(false);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const instance = new Html5Qrcode('nearsave-barcode-reader');
      scannerRef.current = instance;
      setScanning(true);
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 260, height: 140 } },
        (decodedText) => {
          setManualCode(decodedText);
          void stopCamera();
          void lookupBarcode(decodedText);
        },
        () => {}
      );
    } catch {
      setScanning(false);
      setCameraError(
        'கேமரா அணுகல் கிடைக்கவில்லை. கீழே பார்கோடு எண்ணை கைமுறையாக உள்ளிட்டுத் தேடலாம்.'
      );
    }
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const continueToAdd = () => {
    const p = result?.product;
    const params = new URLSearchParams();
    if (manualCode) params.set('barcode', manualCode);
    if (p?.name) params.set('name', p.name);
    if (p?.brand) params.set('brand', p.brand);
    if (p?.category) params.set('category', p.category);
    if (p?.imageUrl) params.set('imageUrl', p.imageUrl);
    if (p?.unit) params.set('unit', p.unit);
    router.push(`/dashboard/add-product?${params.toString()}`);
  };

  return (
    <DashboardShell
      title="பார்கோடு ஸ்கேனர்"
      subtitle="கேமரா மூலம் ஸ்கேன் செய்யவும் அல்லது பார்கோடு எண்ணை உள்ளிட்டுத் தேடவும்"
    >
      <div className="max-w-2xl space-y-6">
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/35 p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div>
            <p className="font-bold">முக்கியக் குறிப்பு — காலாவதி தேதி</p>
            <p className="mt-0.5">
              பார்கோடில் எப்போதும் தொகுப்பின் காலாவதி தேதி இருக்காது. அடுத்தப் பக்கத்தில்
              உண்மையான காலாவதி தேதியை நீங்களே உள்ளிடவும்.
            </p>
          </div>
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <ScanBarcode className="h-5 w-5 text-brand-600 dark:text-limeaccent-400" /> கேமரா ஸ்கேனர்
            </h2>
            {scanning ? (
              <button key="stop-scan-btn" type="button" onClick={stopCamera} className="btn-secondary py-2 px-3 text-xs">
                <CameraOff className="h-3.5 w-3.5 shrink-0" />
                <span translate="no">நிறுத்து</span>
              </button>
            ) : (
              <button key="start-scan-btn" type="button" onClick={startCamera} className="btn-primary py-2 px-3 text-xs">
                <Camera className="h-3.5 w-3.5 shrink-0" />
                <span translate="no">கேமரா தொடங்கு</span>
              </button>
            )}
          </div>

          <div
            id="nearsave-barcode-reader"
            translate="no"
            className={`w-full overflow-hidden rounded-2xl bg-slate-900 ${
              scanning ? 'min-h-[240px]' : 'h-0'
            }`}
          />

          {!scanning && (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1526] p-8 text-center">
              <Camera className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                EAN-13, EAN-8, UPC அல்லது QR குறியீட்டை ஸ்கேன் செய்ய கேமராவைத் தொடங்கவும்.
              </p>
            </div>
          )}

          {cameraError && (
            <p className="mt-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3 text-xs text-red-700 dark:text-red-300">
              {cameraError}
            </p>
          )}
        </div>

        <div className="card-surface p-6">
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            கைமுறை பார்கோடு தேடல்
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            மாதிரி பார்கோடு: <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">8901491101837</code> (Lay&apos;s) அல்லது <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">3017620422003</code> (Nutella).
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void lookupBarcode(manualCode);
            }}
            className="mt-4 flex gap-2"
          >
            <input
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="பார்கோடு எண்ணை உள்ளிடவும்..."
              className="input-field font-mono flex-1"
            />
            <button type="submit" disabled={loading} className="btn-primary shrink-0">
              <Search className="h-4 w-4" />
              {loading ? 'தேடுகிறது...' : 'தேடுக'}
            </button>
          </form>

          {result && (
            <div className="mt-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1526] p-4">
              {result.found && result.product ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    {result.product.imageUrl && (
                      <img
                        src={result.product.imageUrl}
                        alt={result.product.name}
                        className="h-16 w-16 rounded-xl object-cover bg-white border border-slate-200 dark:border-slate-700"
                      />
                    )}
                    <div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-limeaccent-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Open Food Facts-இல் கிடைத்தது
                      </span>
                      <h3 className="text-sm font-bold text-navy-900 dark:text-white mt-0.5 font-latin">
                        {result.product.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {result.product.brand} · {tCategory(result.product.category)} · {result.product.unit}
                      </p>
                    </div>
                  </div>
                  <button onClick={continueToAdd} className="btn-primary w-full">
                    தொடர்ந்து காலாவதி தேதியை உள்ளிடவும் →
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300">{result.message}</p>
                  <button onClick={continueToAdd} className="btn-secondary w-full">
                    பார்கோடு {manualCode} உடன் கைமுறையாகச் சேர்க்க
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
