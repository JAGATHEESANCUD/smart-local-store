'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.latitude, center.longitude],
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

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
    map.setView([center.latitude, center.longitude], radiusKm && radiusKm <= 1 ? 15 : radiusKm && radiusKm <= 3 ? 14 : 12);

    // Optional radius ring
    if (radiusKm) {
      L.circle([center.latitude, center.longitude], {
        radius: radiusKm * 1000,
        color: '#7C3AED',
        weight: 1.5,
        fillColor: '#7C3AED',
        fillOpacity: 0.06,
        dashArray: '6 6',
      }).addTo(group);
    }

    // User location marker
    const userIcon = L.divIcon({
      className: '',
      html: `<div style="width:16px;height:16px;border-radius:9999px;background:#0F172A;border:3px solid #FFFFFF;box-shadow:0 0 0 4px rgba(124,58,237,0.28);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
    L.marker([center.latitude, center.longitude], { icon: userIcon })
      .addTo(group)
      .bindPopup(
        `<div style="padding:12px 14px;"><p style="font-weight:700;font-size:13px;color:#0F172A;margin:0;">Your location</p><p style="font-size:11px;color:#64748B;margin:2px 0 0;">${center.label}</p></div>`
      );

    // Shop pins
    shops.forEach((shop) => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="display:flex;align-items:center;justify-content:center;padding:4px 9px;border-radius:9999px;background:#7C3AED;color:#fff;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid #fff;box-shadow:0 4px 12px rgba(124,58,237,0.35);">${
          shop.activeDealsCount ? `${shop.activeDealsCount} deals` : 'Shop'
        }</div>`,
        iconSize: [64, 26],
        iconAnchor: [32, 13],
      });

      L.marker([shop.latitude, shop.longitude], { icon })
        .addTo(group)
        .bindPopup(
          `<div style="padding:12px 14px;font-family:Inter,sans-serif;">
            <p style="font-size:11px;font-weight:600;color:#7C3AED;margin:0 0 2px;">${shop.category}</p>
            <p style="font-weight:700;font-size:14px;color:#0F172A;margin:0;">${shop.name}</p>
            <p style="font-size:11px;color:#64748B;margin:4px 0 8px;">${shop.area} · ${formatDistance(shop.distanceKm)}</p>
            <a href="/shop/${shop.id}" style="display:inline-block;background:#7C3AED;color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:8px;text-decoration:none;">View Shop & Deals →</a>
          </div>`
        );
    });
  }, [center, shops, radiusKm]);

  return (
    <div
      ref={containerRef}
      style={{ height, width: '100%' }}
      className="rounded-2xl border border-slate-200/80 shadow-soft overflow-hidden bg-slate-100"
    />
  );
}
