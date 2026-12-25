import { LocationState } from '@/types';

/**
 * Computes real Haversine distance in kilometers between two lat/lng coordinates.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function formatDistance(km?: number): string {
  if (km === undefined || Number.isNaN(km)) return 'Distance unavailable';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

/**
 * Preset Indian locality coordinates for instant manual location selection
 * when browser geolocation permission is denied or unavailable.
 */
export const PRESET_LOCATIONS: LocationState[] = [
  {
    latitude: 13.0418,
    longitude: 80.2341,
    label: 'T. Nagar, Chennai',
    city: 'Chennai',
    area: 'T. Nagar',
    pincode: '600017',
    source: 'default',
  },
  {
    latitude: 13.0067,
    longitude: 80.257,
    label: 'Adyar, Chennai',
    city: 'Chennai',
    area: 'Adyar',
    pincode: '600020',
    source: 'manual',
  },
  {
    latitude: 13.085,
    longitude: 80.2101,
    label: 'Anna Nagar, Chennai',
    city: 'Chennai',
    area: 'Anna Nagar',
    pincode: '600040',
    source: 'manual',
  },
  {
    latitude: 12.9716,
    longitude: 77.5946,
    label: 'Indiranagar, Bengaluru',
    city: 'Bengaluru',
    area: 'Indiranagar',
    pincode: '560038',
    source: 'manual',
  },
  {
    latitude: 11.0168,
    longitude: 76.9558,
    label: 'RS Puram, Coimbatore',
    city: 'Coimbatore',
    area: 'RS Puram',
    pincode: '641002',
    source: 'manual',
  },
  {
    latitude: 19.076,
    longitude: 72.8777,
    label: 'Bandra West, Mumbai',
    city: 'Mumbai',
    area: 'Bandra West',
    pincode: '400050',
    source: 'manual',
  },
];

export const DEFAULT_LOCATION: LocationState = PRESET_LOCATIONS[0];
