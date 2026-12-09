import { Circuit } from '../models/circuit.model';

/** The full name ("Autódromo José Carlos Pace") when there is one, else the short name. */
export const circuitTitle = (c: Pick<Circuit, 'name' | 'description'>): string =>
  c.description?.trim() || c.name?.trim() || '';

const inRange = (value: number | null | undefined, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= max;

export function mapUrl(c: Pick<Circuit, 'latitude' | 'longitude'>): string | null {
  const { latitude: lat, longitude: lon } = c;
  if (!inRange(lat, 90) || !inRange(lon, 180)) return null;
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=14/${lat}/${lon}`;
}

export const circuitPlace = (c: Pick<Circuit, 'city' | 'country'>): string =>
  [c.city, c.country].map(part => part?.trim()).filter(Boolean).join(', ');
