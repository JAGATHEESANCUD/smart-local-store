'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bluetooth,
  BluetoothConnected,
  Camera,
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  Receipt,
  ScanBarcode,
  Search,
  Trash2,
  Usb,
  X,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import {
  ConnectedPrinter,
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  isWebBluetoothSupported,
  printInvoiceViaBluetooth,
} from '@/lib/hardware/bluetoothPrinter';
import { useHidBarcodeScanner } from '@/lib/hardware/hidScanner';
import { getDaysUntilExpiry } from '@/lib/expiry';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import type { BillingInvoice } from '@/types';

export default function DashboardBillingPage() {
  const {
    currentShop,
    products,
    batches,
    discounts,
    billingInvoices,
    createBillingInvoice,
    toggleBillingEnabled,
    pushToast,
  } = useNearSave();
  const { t } = useLanguage();

  const [cart, setCart] = useState<Array<{ batchId: string; quantity: number }>>([]);
  const [search, setSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card'>('cash');
  const [scanMessage, setScanMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [hidEnabled, setHidEnabled] = useState(true);
  const [lastScanned, setLastScanned] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  const [printer, setPrinter] = useState<ConnectedPrinter | null>(null);
  const [connectingPrinter, setConnectingPrinter] = useState(false);
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<BillingInvoice | null>(null);
  const [btSupported, setBtSupported] = useState(false);

  useEffect(() => {
    setBtSupported(isWebBluetoothSupported());
    return () => {
      disconnectBluetoothPrinter(printer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shopId = currentShop?.id;
  const shopInvoices = useMemo(
    () => (shopId ? billingInvoices.filter((inv) => inv.shopId === shopId) : []),
    [billingInvoices, shopId]
  );

  // Strict per-shop non-expired sellable inventory
  const sellableItems = useMemo(() => {
    if (!shopId) return [];
    const now = Date.now();
    return batches
      .filter((b) => b.shopId === shopId)
      .map((batch) => {
        const product = products.find((p) => p.id === batch.productId && p.shopId === shopId);
        if (!product) return null;
        const available = batch.quantity - batch.reservedQuantity;
        const daysLeft = getDaysUntilExpiry(batch.expiryDate);
        if (available <= 0 || daysLeft < 0) return null;

        const disc = discounts.find(
          (d) =>
            d.batchId === batch.id &&
            d.status === 'published' &&
            new Date(d.startsAt).getTime() <= now &&
            new Date(d.endsAt).getTime() >= now
        );
        const unitPrice = disc ? disc.finalPrice : product.originalPrice;

        return {
          batch,
          product,
          available,
          unitPrice,
          hasDiscount: Boolean(disc),
          discountPct: disc?.discountPercentage ?? 0,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [batches, products, discounts, shopId]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sellableItems.slice(0, 12);
    return sellableItems.filter(
      (item) =>
        item.product.name.toLowerCase().includes(q) ||
        (item.product.brand || '').toLowerCase().includes(q) ||
        (item.product.barcode || '').toLowerCase().includes(q) ||
        (item.batch.batchNumber || '').toLowerCase().includes(q)
    );
  }, [sellableItems, search]);

  const addBatchToCart = useCallback(
    (batchId: string) => {
      const found = sellableItems.find((i) => i.batch.id === batchId);
      if (!found) return;
      setCart((prev) => {
        const existing = prev.find((c) => c.batchId === batchId);
        if (existing) {
          if (existing.quantity >= found.available) {
            setScanMessage({
              type: 'err',
              text: t(`அதிகபட்ச இருப்பு ${found.available} மட்டுமே`, `Max stock available: ${found.available}`),
            });
            return prev;
          }
          return prev.map((c) =>
            c.batchId === batchId ? { ...c, quantity: c.quantity + 1 } : c
          );
        }
        return [...prev, { batchId, quantity: 1 }];
      });
    },
    [sellableItems, t]
  );

  const handleBarcodeMatch = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;
      setLastScanned(code);
      const match = sellableItems.find(
        (i) =>
          (i.product.barcode && i.product.barcode.toLowerCase() === code.toLowerCase()) ||
          (i.batch.batchNumber || '').toLowerCase() === code.toLowerCase()
      );
      if (match) {
        addBatchToCart(match.batch.id);
        setScanMessage({
          type: 'ok',
          text: `${match.product.name} ${t('பில்லில் சேர்க்கப்பட்டது', 'added to bill')}`,
        });
        setBarcodeInput('');
      } else {
        setScanMessage({
          type: 'err',
          text: t(
            `பார்கோடு "${code}" கடையில் கிடைக்கவில்லை. கீழே பெயரில் தேடவும்.`,
            `Barcode "${code}" not found in shop stock. Search by name below.`
          ),
        });
      }
    },
    [sellableItems, addBatchToCart, t]
  );

  useHidBarcodeScanner({
    enabled: hidEnabled,
    onScan: handleBarcodeMatch,
  });

  const stopCamera = useCallback(async () => {
    try {
      if (scannerRef.current) {
        await scannerRef.current.stop();
        scannerRef.current.clear();
        scannerRef.current = null;
      }
    } catch {
      // Ignore stop errors
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    try {
      setCameraActive(true);
      const { Html5Qrcode } = await import('html5-qrcode');
      const instance = new Html5Qrcode('dashboard-billing-camera');
      scannerRef.current = instance;
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 120 } },
        (decodedText) => {
          handleBarcodeMatch(decodedText);
          void stopCamera();
        },
        () => {}
      );
    } catch {
      setCameraActive(false);
      setScanMessage({
        type: 'err',
        text: t(
          'கேமராவைத் திறக்க முடியவில்லை. USB/Bluetooth ஸ்கேனர் அல்லது கைமுறை தேடலைப் பயன்படுத்தவும்.',
          'Unable to open camera. Use a USB/Bluetooth scanner or manual search.'
        ),
      });
    }
  };

  const cartDetails = useMemo(
    () =>
      cart
        .map((c) => {
          const info = sellableItems.find((i) => i.batch.id === c.batchId);
          if (!info) return null;
          return {
            ...c,
            info,
            lineTotal: Number((info.unitPrice * c.quantity).toFixed(2)),
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [cart, sellableItems]
  );

  const billTotal = useMemo(
    () => Number(cartDetails.reduce((s, d) => s + d.lineTotal, 0).toFixed(2)),
    [cartDetails]
  );

  const handleConnectPrinter = async () => {
    if (printer) {
      disconnectBluetoothPrinter(printer);
      setPrinter(null);
      pushToast(t('பிரிண்டர் துண்டிக்கப்பட்டது', 'Bluetooth printer disconnected'), undefined, 'info');
      return;
    }
    setConnectingPrinter(true);
    try {
      const connected = await connectBluetoothPrinter();
      setPrinter(connected);
      pushToast(`${connected.name} ${t('இணைக்கப்பட்டது', 'connected')}`, undefined, 'success');
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : 'Unable to connect printer',
        undefined,
        'error'
      );
    } finally {
      setConnectingPrinter(false);
    }
  };

  const handlePrintInvoice = async (invoice: BillingInvoice, mode: 'bt' | 'browser') => {
    setActiveReceipt(invoice);
    if (mode === 'bt') {
      if (!printer) {
        pushToast(t('முதலில் Bluetooth பிரிண்டரை இணைக்கவும்.', 'Connect a Bluetooth printer first.'), undefined, 'info');
        return;
      }
      setPrintingId(invoice.id);
      try {
        await printInvoiceViaBluetooth(
          printer,
          invoice,
          currentShop?.name || 'NearSave Shop',
          currentShop?.address,
          currentShop?.phone
        );
        pushToast(t('பில் Bluetooth பிரிண்டரில் அச்சிடப்பட்டது', 'Receipt printed via Bluetooth'), undefined, 'success');
      } catch (err) {
        pushToast(
          err instanceof Error ? err.message : t('அச்சிட முடியவில்லை', 'Bluetooth print failed'),
          undefined,
          'error'
        );
      } finally {
        setPrintingId(null);
      }
      return;
    }
    setTimeout(() => window.print(), 120);
  };

  const handleGenerateBill = () => {
    if (!cartDetails.length) return;
    const res = createBillingInvoice({
      items: cartDetails.map((d) => ({ batchId: d.batchId, quantity: d.quantity })),
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      paymentMethod,
    });
    if (!res.ok || !res.invoice) {
      pushToast(res.message, undefined, 'error');
      return;
    }
    setActiveReceipt(res.invoice);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setScanMessage({
      type: 'ok',
      text: `${t('பில் உருவாக்கப்பட்டது', 'Bill generated')}: ${res.invoice.invoiceNumber}`,
    });
  };

  const billingEnabled = currentShop?.billingEnabled !== false;

  return (
    <DashboardShell
      title={t('பில்லிங் (POS)', 'Billing (POS)')}
      subtitle={t(
        'பார்கோடு ஸ்கேன் செய்து விரைவாக பில் உருவாக்கி அச்சிடவும்',
        'Scan barcodes with camera or USB/Bluetooth scanner, generate bills & print receipts.'
      )}
      action={
        <button
          type="button"
          onClick={() => void handleConnectPrinter()}
          disabled={connectingPrinter}
          className="btn-primary min-h-0 py-2 px-3.5 text-xs whitespace-nowrap"
        >
          {printer ? <BluetoothConnected className="h-3.5 w-3.5" /> : <Bluetooth className="h-3.5 w-3.5" />}
          {printer ? printer.name.slice(0, 12) : connectingPrinter ? '...' : t('பிரிண்டர்', 'BT Printer')}
        </button>
      }
    >
      {/* Hardware Bar */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mb-5">
        <div className="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-hover)] text-[var(--primary)]">
              <Usb className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--text)]">
                {t('USB / Bluetooth ஸ்கேனர்', 'Wired / Wireless Barcode Scanner')}
              </p>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {hidEnabled
                  ? lastScanned
                    ? `${t('கடைசி ஸ்கேன்:', 'Last scan:')} ${lastScanned}`
                    : t('நேராக ஸ்கேன் செய்யத் தயார்', 'Ready — scan with any paired USB/BT gun')
                  : t('நிறுத்தப்பட்டுள்ளது', 'Paused')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setHidEnabled((v) => !v)}
            className={hidEnabled ? 'btn-primary min-h-0 py-1.5 px-3.5 text-xs' : 'btn-secondary min-h-0 py-1.5 px-3.5 text-xs'}
          >
            <ScanBarcode className="h-3.5 w-3.5" />
            {hidEnabled ? t('இயக்கத்தில்', 'Active') : t('இயக்கு', 'Enable')}
          </button>
        </div>

        <div className="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-hover)] text-[var(--primary)]">
              {printer ? <BluetoothConnected className="h-5 w-5" /> : <Printer className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--text)]">
                {t('ப்ளூடூத் தெர்மல் பிரிண்டர்', 'Bluetooth Thermal Printer')}
              </p>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {printer
                  ? `${printer.name} · ${t('அச்சிடத் தயார்', 'Ready')}`
                  : btSupported
                    ? t('58mm/80mm BLE பிரிண்டரை இணைக்கவும்', 'Pair a nearby 58mm/80mm BLE printer')
                    : t('Browser Print பயன்படுத்தப்படும்', 'Use Browser Print fallback')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleConnectPrinter()}
            disabled={connectingPrinter}
            className={printer ? 'btn-secondary min-h-0 py-1.5 px-3.5 text-xs' : 'btn-primary min-h-0 py-1.5 px-3.5 text-xs'}
          >
            <Bluetooth className="h-3.5 w-3.5" />
            {printer ? t('துண்டி', 'Disconnect') : t('இணை', 'Pair')}
          </button>
        </div>
      </div>

      {!billingEnabled && (
        <div className="card-surface p-4 mb-5 flex flex-wrap items-center justify-between gap-3 border-l-4 border-l-[var(--primary)]">
          <p className="text-xs text-[var(--text)]">
            {t('இந்த கடைக்கு பில்லிங் வசதி நிறுத்தப்பட்டுள்ளது.', 'Billing is currently disabled for this shop.')}
          </p>
          <button type="button" onClick={() => toggleBillingEnabled(true)} className="btn-primary min-h-0 py-1.5 px-4 text-xs">
            {t('பில்லிங் இயக்கு', 'Enable Billing')}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left: Scan + Search + Product List */}
        <div className="lg:col-span-7 card-surface p-4 sm:p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
              <ScanBarcode className="h-4 w-4 text-[var(--primary)]" />
              {t('பொருட்களை ஸ்கேன் / தேடவும்', 'Scan or Search Products')}
            </h2>
            <button
              type="button"
              onClick={() => (cameraActive ? void stopCamera() : void startCamera())}
              className="btn-secondary min-h-0 py-1.5 px-3 text-xs"
            >
              {cameraActive ? <X className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
              {cameraActive ? t('நிறுத்து', 'Stop Camera') : t('கேமரா ஸ்கேன்', 'Camera Scan')}
            </button>
          </div>

          {cameraActive && (
            <div
              id="dashboard-billing-camera"
              className="w-full overflow-hidden rounded-xl border border-[var(--border)] bg-black min-h-[220px]"
            />
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleBarcodeMatch(barcodeInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              data-hid-scanner="true"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder={t('பார்கோடு ஸ்கேன் செய்க அல்லது தட்டச்சு செய்க...', 'Scan barcode or type code...')}
              className="input-field flex-1 font-latin"
            />
            <button type="submit" className="btn-primary shrink-0 px-4 text-xs">
              {t('சேர்', 'Add')}
            </button>
          </form>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('பொருள் பெயர், பிராண்ட் அல்லது தொகுப்பு எண் தேடு...', 'Search product name, brand, or batch...')}
              className="input-field pl-9"
            />
          </div>

          {scanMessage && (
            <div
              className={`rounded-xl px-3.5 py-2 text-xs font-medium border ${
                scanMessage.type === 'ok'
                  ? 'bg-[var(--surface-hover)] text-[var(--primary)] border-[var(--border)]'
                  : 'bg-red-500/10 text-red-600 dark:text-red-300 border-red-400/40'
              }`}
            >
              {scanMessage.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
            {filteredItems.map(({ batch, product, available, unitPrice, hasDiscount, discountPct }) => (
              <button
                key={batch.id}
                type="button"
                onClick={() => addBatchToCart(batch.id)}
                className="text-left rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 transition hover:border-[var(--primary)] hover:bg-[var(--surface-hover)] flex flex-col gap-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--text)] leading-snug line-clamp-2 font-latin">
                    {product.name}
                  </span>
                  {hasDiscount && <span className="badge text-[10px] py-0.5 px-2 shrink-0">−{Math.round(discountPct)}%</span>}
                </div>
                <p className="text-[11px] text-[var(--text-muted)] font-latin">
                  {product.brand || product.category} · {available} {product.unit} {t('உள்ளது', 'left')}
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-sm font-bold text-[var(--primary)] font-latin">
                    {formatCurrency(unitPrice)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--btn-text)]">
                    <Plus className="h-3 w-3" /> {t('சேர்', 'Add')}
                  </span>
                </div>
              </button>
            ))}
            {filteredItems.length === 0 && (
              <p className="col-span-full py-8 text-center text-xs text-[var(--text-muted)]">
                {t('பொருத்தமான இருப்புப் பொருட்கள் இல்லை.', 'No matching in-stock products found.')}
              </p>
            )}
          </div>
        </div>

        {/* Right: Active Bill + Receipt */}
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <div className="card-surface p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[var(--primary)]" />
                {t('தற்போதைய பில்', 'Current Bill')}
              </h2>
              {cart.length > 0 && (
                <button type="button" onClick={() => setCart([])} className="text-xs font-semibold text-red-500 hover:underline">
                  {t('காலியாக்கு', 'Clear')}
                </button>
              )}
            </div>

            {cartDetails.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-6 text-center text-xs text-[var(--text-muted)]">
                {t('பார்கோடு ஸ்கேன் செய்து பில்லில் பொருட்களைச் சேர்க்கவும்.', 'Scan a barcode or tap products on the left to add them to the bill.')}
              </div>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {cartDetails.map(({ batchId, quantity, info, lineTotal }) => (
                  <div key={batchId} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[var(--text)] truncate font-latin">{info.product.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)] font-latin">
                        {formatCurrency(info.unitPrice)} × {quantity} = <strong className="text-[var(--primary)]">{formatCurrency(lineTotal)}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((c) => (c.batchId === batchId ? { ...c, quantity: c.quantity - 1 } : c)).filter((c) => c.quantity > 0)
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold font-latin">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => addBatchToCart(batchId)}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCart((prev) => prev.filter((c) => c.batchId !== batchId))}
                        className="ml-1 flex h-7 w-7 items-center justify-center rounded-full text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder={t('வாடிக்கையாளர் பெயர்', 'Customer name (optional)')} className="input-field text-xs" />
              <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder={t('கைபேசி எண்', 'Phone (optional)')} className="input-field text-xs font-latin" />
            </div>

            <div className="flex gap-2">
              {(['cash', 'upi', 'card'] as const).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMethod(pm)}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold border transition ${
                    paymentMethod === pm
                      ? 'bg-[var(--primary)] text-[var(--btn-text)] border-[var(--primary)]'
                      : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
                  }`}
                >
                  {pm.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
              <span className="text-sm font-semibold text-[var(--text-muted)]">{t('மொத்தத் தொகை', 'Total Amount')}</span>
              <span className="text-2xl font-extrabold text-[var(--primary)] font-latin tabular-nums">{formatCurrency(billTotal)}</span>
            </div>

            <button type="button" onClick={handleGenerateBill} disabled={!cartDetails.length} className="btn-primary w-full">
              <CheckCircle2 className="h-4 w-4" />
              {t('பில் உருவாக்கு', 'Generate Bill')}
            </button>
          </div>

          {activeReceipt && (
            <div className="card-surface p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--text)]">{t('ரசீது முன்னோட்டம்', 'Receipt Preview')}</h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={printingId === activeReceipt.id}
                    onClick={() => void handlePrintInvoice(activeReceipt, 'bt')}
                    className="btn-accent min-h-0 py-1.5 px-3 text-xs"
                  >
                    <Bluetooth className="h-3.5 w-3.5" /> BT
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePrintInvoice(activeReceipt, 'browser')}
                    className="btn-secondary min-h-0 py-1.5 px-3 text-xs"
                  >
                    <Printer className="h-3.5 w-3.5" /> {t('அச்சு', 'Print')}
                  </button>
                </div>
              </div>
              <div id="thermal-receipt-print" className="rounded-xl border border-dashed border-[var(--border)] bg-white text-[#1C1C1C] p-4 font-mono text-[11px] leading-relaxed">
                <div className="text-center border-b border-dashed border-neutral-400 pb-2 mb-2">
                  <p className="font-bold text-sm uppercase">{currentShop?.name || 'NearSave Shop'}</p>
                  {currentShop?.address && <p>{currentShop.address}</p>}
                  {currentShop?.phone && <p>Tel: {currentShop.phone}</p>}
                </div>
                <div className="flex justify-between">
                  <span>Bill: {activeReceipt.invoiceNumber}</span>
                  <span>{activeReceipt.paymentMethod.toUpperCase()}</span>
                </div>
                <p className="text-[10px] text-neutral-600 mb-2">{formatDateTime(activeReceipt.createdAt)}</p>
                <div className="border-t border-b border-dashed border-neutral-400 py-2 my-2 space-y-1">
                  {activeReceipt.items.map((item, i) => (
                    <div key={`${item.batchId}-${i}`} className="flex justify-between gap-2">
                      <span className="truncate">{item.productName} ({item.quantity} {item.unit})</span>
                      <span className="shrink-0">₹{item.lineTotal.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between font-bold text-xs">
                  <span>TOTAL ({activeReceipt.itemsCount} items)</span>
                  <span>₹{activeReceipt.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Bills */}
      <div className="mt-6 card-surface p-4 sm:p-5">
        <h2 className="text-base font-bold text-[var(--text)] mb-4">{t('சமீபத்திய பில்கள்', 'Recent Bills')}</h2>
        {shopInvoices.length === 0 ? (
          <p className="py-6 text-center text-xs text-[var(--text-muted)]">{t('இன்னும் பில்கள் உருவாக்கப்படவில்லை.', 'No bills generated yet.')}</p>
        ) : (
          <div className="space-y-2.5">
            {shopInvoices.slice(0, 10).map((inv) => (
              <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                <div className="min-w-0">
                  <p className="font-mono font-bold text-[var(--text)]">{inv.invoiceNumber}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {inv.customerName || t('நேரடி வாடிக்கையாளர்', 'Walk-in')} · {inv.itemsCount} {t('பொருட்கள்', 'items')} · {inv.paymentMethod.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <strong className="text-sm text-[var(--primary)] font-latin">{formatCurrency(inv.totalAmount)}</strong>
                  <button type="button" onClick={() => void handlePrintInvoice(inv, 'bt')} className="btn-accent min-h-0 py-1 px-2.5 text-[11px]">BT</button>
                  <button type="button" onClick={() => void handlePrintInvoice(inv, 'browser')} className="btn-secondary min-h-0 py-1 px-2.5 text-[11px]">{t('அச்சு', 'Print')}</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
