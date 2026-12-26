'use client';

import type { BillingInvoice } from '@/types';

/**
 * Common BLE GATT service UUIDs used by 58mm / 80mm thermal receipt printers
 * (Epson, Xprinter, Goojprt, Posbank, MPT-II, Sunmi, generic ESC/POS BLE printers).
 */
const THERMAL_PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000fee7-0000-1000-8000-00805f9b34fb',
];

type BleChar = {
  properties: { write?: boolean; writeWithoutResponse?: boolean };
  writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
  writeValue: (data: BufferSource) => Promise<void>;
};

type BleDevice = {
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<{
      getPrimaryServices: () => Promise<
        Array<{ getCharacteristics: () => Promise<BleChar[]> }>
      >;
    }>;
    disconnect: () => void;
  };
};

export interface ConnectedPrinter {
  device: BleDevice;
  characteristic: BleChar;
  name: string;
}

export function isWebBluetoothSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof (navigator as Navigator & { bluetooth?: unknown }).bluetooth !== 'undefined'
  );
}

export async function connectBluetoothPrinter(): Promise<ConnectedPrinter> {
  if (!isWebBluetoothSupported()) {
    throw new Error(
      'Web Bluetooth is not supported in this browser. Use Chrome/Edge on Android or Desktop, or click Print Receipt.'
    );
  }

  const bt = (
    navigator as Navigator & {
      bluetooth: {
        requestDevice: (options: {
          acceptAllDevices?: boolean;
          optionalServices?: string[];
        }) => Promise<BleDevice>;
      };
    }
  ).bluetooth;

  const device = await bt.requestDevice({
    acceptAllDevices: true,
    optionalServices: THERMAL_PRINTER_SERVICES,
  });

  if (!device.gatt) {
    throw new Error('Selected Bluetooth device does not support GATT printing.');
  }

  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();

  let writable: BleChar | null = null;
  for (const service of services) {
    try {
      const chars = await service.getCharacteristics();
      const found = chars.find(
        (c) => c.properties?.writeWithoutResponse || c.properties?.write
      );
      if (found) {
        writable = found;
        break;
      }
    } catch {
      // Skip unreadable services and continue scanning
    }
  }

  if (!writable) {
    device.gatt.disconnect();
    throw new Error(
      'No writable print characteristic found on this device. Make sure it is a BLE thermal printer.'
    );
  }

  return {
    device,
    characteristic: writable,
    name: device.name || 'Bluetooth Thermal Printer',
  };
}

export function disconnectBluetoothPrinter(printer: ConnectedPrinter | null): void {
  try {
    if (printer?.device.gatt?.connected) {
      printer.device.gatt.disconnect();
    }
  } catch {
    // Ignore disconnect errors
  }
}

function padLine(left: string, right: string, width = 32): string {
  const space = Math.max(1, width - left.length - right.length);
  return left.slice(0, Math.max(1, width - right.length - 1)) + ' '.repeat(space) + right;
}

export function formatEscPosReceipt(
  invoice: BillingInvoice,
  shopName: string,
  shopAddress?: string,
  shopPhone?: string
): Uint8Array {
  const encoder = new TextEncoder();
  const divider = '-'.repeat(32);
  const dateStr = new Date(invoice.createdAt).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const lines: string[] = [
    '',
    shopName.toUpperCase().slice(0, 32),
    ...(shopAddress ? [shopAddress.slice(0, 32)] : []),
    ...(shopPhone ? [`Tel: ${shopPhone}`] : []),
    divider,
    `Bill: ${invoice.invoiceNumber}`,
    `Date: ${dateStr}`,
    ...(invoice.customerName ? [`Cust: ${invoice.customerName.slice(0, 26)}`] : []),
    ...(invoice.customerPhone ? [`Mob : ${invoice.customerPhone}`] : []),
    `Pay : ${invoice.paymentMethod.toUpperCase()}`,
    divider,
    padLine('ITEM', 'AMOUNT'),
    divider,
  ];

  for (const item of invoice.items) {
    lines.push(item.productName.slice(0, 32));
    lines.push(
      padLine(
        `  ${item.quantity} ${item.unit} x Rs.${item.unitPrice.toFixed(2)}`,
        `Rs.${item.lineTotal.toFixed(2)}`
      )
    );
  }

  lines.push(divider);
  lines.push(padLine('ITEMS', String(invoice.itemsCount)));
  lines.push(padLine('TOTAL', `Rs.${invoice.totalAmount.toFixed(2)}`));
  lines.push(divider);
  lines.push('Thank you! Save More. Waste Less');
  lines.push('Powered by NearSave');
  lines.push('\n\n\n');

  const init = [0x1b, 0x40]; // ESC @ initialize
  const alignCenter = [0x1b, 0x61, 0x01];
  const alignLeft = [0x1b, 0x61, 0x00];
  const cut = [0x1d, 0x56, 0x41, 0x10]; // partial feed + cut

  const headerBytes = encoder.encode(`${lines.slice(0, 3).join('\n')}\n`);
  const bodyBytes = encoder.encode(`${lines.slice(3).join('\n')}\n`);

  const merged = new Uint8Array(
    init.length +
      alignCenter.length +
      headerBytes.length +
      alignLeft.length +
      bodyBytes.length +
      cut.length
  );
  let offset = 0;
  for (const chunk of [
    new Uint8Array(init),
    new Uint8Array(alignCenter),
    headerBytes,
    new Uint8Array(alignLeft),
    bodyBytes,
    new Uint8Array(cut),
  ]) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

export async function printInvoiceViaBluetooth(
  printer: ConnectedPrinter,
  invoice: BillingInvoice,
  shopName: string,
  shopAddress?: string,
  shopPhone?: string
): Promise<void> {
  const payload = formatEscPosReceipt(invoice, shopName, shopAddress, shopPhone);
  const CHUNK_SIZE = 100; // safe BLE MTU chunk size

  for (let i = 0; i < payload.length; i += CHUNK_SIZE) {
    const chunk = payload.slice(i, i + CHUNK_SIZE);
    if (
      printer.characteristic.properties.writeWithoutResponse &&
      printer.characteristic.writeValueWithoutResponse
    ) {
      await printer.characteristic.writeValueWithoutResponse(chunk);
    } else {
      await printer.characteristic.writeValue(chunk);
    }
    await new Promise((r) => setTimeout(r, 25));
  }
}
