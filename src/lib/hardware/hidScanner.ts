'use client';

import { useEffect, useRef } from 'react';

interface HidScannerOptions {
  enabled: boolean;
  onScan: (barcode: string) => void;
  minLength?: number;
  maxIntervalMs?: number;
}

/**
 * Listens for rapid keystroke bursts emitted by wired USB or wireless Bluetooth
 * HID barcode scanners (keyboard-wedge mode) and invokes `onScan` on Enter.
 * Normal human typing inside inputs is ignored automatically.
 */
export function useHidBarcodeScanner({
  enabled,
  onScan,
  minLength = 4,
  maxIntervalMs = 65,
}: HidScannerOptions) {
  const bufferRef = useRef('');
  const lastTimeRef = useRef(0);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!enabled) {
      bufferRef.current = '';
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Ignore normal typing unless user explicitly focuses our scanner input (handled on the input itself)
      if (isEditable && !target.dataset.hidScanner) {
        return;
      }

      const now = Date.now();
      if (now - lastTimeRef.current > maxIntervalMs) {
        bufferRef.current = '';
      }
      lastTimeRef.current = now;

      if (e.key === 'Enter') {
        const code = bufferRef.current.trim();
        bufferRef.current = '';
        if (code.length >= minLength) {
          e.preventDefault();
          onScanRef.current(code);
        }
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        bufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, minLength, maxIntervalMs]);
}
