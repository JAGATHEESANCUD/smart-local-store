'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed } from 'lucide-react';
import { Shop } from '@/types';
import { formatDistance } from '@/lib/geo';

interface MapShop extends Shop {
  distanceKm?: number;
  activeDealsCount?: number;
}

export default function NearbyMap({
  center,
  shops,
  radiusKm,
  height = '440px',
}: {
  center: { latitude: number; longitude: number; label: string };
  shops: MapShop[];
  radiusKm?: number;
  height?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const lastCenterRef = useRef<string>('');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.latitude, center.longitude],
      zoom: 13,
      scrollWheelZoom: true,
      dragging: true,
      touchZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: true,
      zoomControl: true,
      minZoom: 3,
      maxZoom: 19,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);
    lastCenterRef.current = `${center.latitude.toFixed(5)},${center.longitude.toFixed(5)}`;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [center.latitude, center.longitude]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Only fly when the center coordinate actually changes — never fight the user panning/zooming
    const centerKey = `${center.latitude.toFixed(5)},${center.longitude.toFixed(5)}`;
    if (lastCenterRef.current !== centerKey) {
      lastCenterRef.current = centerKey;
      map.flyTo(
        [center.latitude, center.longitude],
        radiusKm && radiusKm <= 1 ? 15 : radiusKm && radiusKm <= 3 ? 14 : 13,
        { duration: 0.6 }
      );
    }

    // Optional radius ring (Oceanic Teal)
    if (radiusKm) {
      L.circle([center.latitude, center.longitude], {
        radius: radiusKm * 1000,
        color: '#0D9488',
        weight: 1.5,
        fillColor: '#0D9488',
        fillOpacity: 0.08,
        dashArray: '6 6',
      }).addTo(group);
    }

    // Customer view center marker (read-only)
    const userIcon = L.divIcon({
      className: '',
      html: `<div style="width:16px;height:16px;border-radius:9999px;background:#0284C7;border:3px solid #FFFFFF;box-shadow:0 0 0 4px rgba(2,132,199,0.28);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
    L.marker([center.latitude, center.longitude], { icon: userIcon, draggable: false })
      .addTo(group)
      .bindPopup(
        `<div style="padding:12px 14px;font-family:system-ui,sans-serif;"><p style="font-weight:700;font-size:13px;color:#134E4A;margin:0;">Your location</p><p style="font-size:11px;color:#5C7C7A;margin:2px 0 0;">${center.label}</p></div>`
      );

    // Fixed read-only shop pins (customers cannot move or edit shop locations)
    shops.forEach((shop) => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="display:flex;align-items:center;justify-content:center;padding:4px 10px;border-radius:9999px;background:#0D9488;color:#fff;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid #fff;box-shadow:0 4px 12px rgba(13,148,136,0.38);">${
          shop.activeDealsCount ? `${shop.activeDealsCount} deals` : 'Shop'
        }</div>`,
        iconSize: [68, 26],
        iconAnchor: [34, 13],
      });

      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`;
      L.marker([shop.latitude, shop.longitude], { icon, draggable: false })
        .addTo(group)
        .bindPopup(
          `<div style="padding:12px 14px;font-family:system-ui,sans-serif;">
            <p style="font-size:11px;font-weight:600;color:#0284C7;margin:0 0 2px;">${shop.category}</p>
            <p style="font-weight:700;font-size:14px;color:#134E4A;margin:0;">${shop.name}</p>
            <p style="font-size:11px;color:#5C7C7A;margin:4px 0 10px;">${shop.area || shop.city} · ${formatDistance(shop.distanceKm)}</p>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <a href="/shop/${shop.id}" style="display:inline-block;background:#0D9488;color:#fff;font-size:11px;font-weight:600;padding:6px 10px;border-radius:8px;text-decoration:none;">View Shop</a>
              <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#0284C7;color:#fff;font-size:11px;font-weight:600;padding:6px 10px;border-radius:8px;text-decoration:none;">Directions ↗</a>
            </div>
          </div>`
        );
    });
  }, [center, shops, radiusKm]);

  const handleRecenter = () => {
    mapRef.current?.flyTo([center.latitude, center.longitude], 14, { duration: 0.5 });
  };

  return (
    <div className="relative rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--surface-hover)]" style={{ height, width: '100%' }}>
      <div ref={containerRef} style={{ height: '100%', width: '100%' }} />
      <button
        type="button"
        onClick={handleRecenter}
        title="Recenter map"
        aria-label="Recenter map"
        className="absolute bottom-4 right-4 z-[400] flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] shadow-md transition hover:bg-[var(--surface-hover)]"
      >
        <LocateFixed className="h-4 w-4" />
      </button>
    </div>
  );
}
