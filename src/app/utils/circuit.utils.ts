import { Circuit, CircuitCuriosity, LapRecord, RecentWinner } from '../models/circuit.model';
import { httpsUrl } from './source.utils';
import { foldText } from './text.utils';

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

export interface CategoryTab {
  key: string;
  label: string;
}

const UNNAMED_CATEGORY = 'Geral';

export const categoryKey = (category: string | null | undefined): string => foldText(category);

const isF1 = (key: string, short: string | null | undefined): boolean =>
  key === 'formula 1' || foldText(short) === 'f1';

function validRecord(r: LapRecord | null | undefined): LapRecord | null {
  const time = r?.time?.trim();
  if (!r || !time) return null;
  return {
    category: r.category?.trim() ?? '',
    categoryShort: r.categoryShort?.trim() || null,
    time,
    driver: r.driver?.trim() || null,
    year: Number.isInteger(r.year) ? r.year : null,
    sourceUrl: httpsUrl(r.sourceUrl),
  };
}

/** New APIs send one record per category; older ones only the single lapRecord* fields. */
export function lapRecordsOf(c: Pick<Circuit, 'lapRecords' | 'lapRecordTime' | 'lapRecordDriver'
  | 'lapRecordYear' | 'lapRecordCategory'>): LapRecord[] {
  const records = (c.lapRecords ?? []).map(validRecord).filter((r): r is LapRecord => !!r);
  if (records.length) return records;
  const legacy = validRecord({ category: c.lapRecordCategory ?? '', time: c.lapRecordTime ?? '',
    driver: c.lapRecordDriver, year: c.lapRecordYear });
  return legacy ? [legacy] : [];
}

/** The record of the race's category when there is one, else the circuit's main record. */
export function lapRecordFor(c: Parameters<typeof lapRecordsOf>[0], category: string | null | undefined): LapRecord | null {
  const records = lapRecordsOf(c);
  const key = categoryKey(category);
  return records.find(r => key && categoryKey(r.category) === key) ?? records[0] ?? null;
}

/** Only categories with a record or a winner, F1 first, then in the order the API sent them. */
export function categoryTabsOf(c: Parameters<typeof lapRecordsOf>[0] & Pick<Circuit, 'recentWinners'>): CategoryTab[] {
  const entries = [...lapRecordsOf(c), ...recentWinnersOf(c)];
  const tabs = new Map<string, CategoryTab & { f1: boolean }>();
  for (const { category, categoryShort } of entries) {
    const key = categoryKey(category);
    if (!tabs.has(key)) tabs.set(key, { key, label: category || UNNAMED_CATEGORY, f1: isF1(key, categoryShort) });
  }
  return [...tabs.values()]
    .sort((a, b) => Number(b.f1) - Number(a.f1))
    .map(({ key, label }) => ({ key, label }));
}

/** Matches the name, the full name, the city or the country, ignoring accents and case. */
export function circuitMatches(c: Pick<Circuit, 'name' | 'description' | 'city' | 'country'>, query: string): boolean {
  const term = foldText(query);
  return !term || [c.name, c.description, c.city, c.country].some(field => foldText(field).includes(term));
}
