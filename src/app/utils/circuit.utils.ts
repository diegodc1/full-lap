import { Circuit, CircuitCuriosity, RecentWinner } from '../models/circuit.model';
import { httpsUrl } from './source.utils';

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

export interface Curiosity {
  text: string;
  sourceUrl: string;
  sourceHost: string;
}

/** Each curiosity is shown only with its https source; older APIs send none. */
export function curiositiesOf(c: Pick<Circuit, 'curiosities'>): Curiosity[] {
  return (c.curiosities ?? []).flatMap(({ text, sourceUrl }: CircuitCuriosity) => {
    const url = httpsUrl(sourceUrl);
    const body = text?.trim();
    return url && body ? [{ text: body, sourceUrl: url, sourceHost: new URL(url).hostname.replace(/^www\./, '') }] : [];
  });
}

export function recentWinnersOf(c: Pick<Circuit, 'recentWinners'>): RecentWinner[] {
  return (c.recentWinners ?? [])
    .filter(w => Number.isInteger(w?.year) && w.category?.trim() && w.driver?.trim())
    .sort((a, b) => b.year - a.year || a.category.localeCompare(b.category, 'pt-BR'));
}
