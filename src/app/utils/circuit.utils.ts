import { Circuit, CircuitCuriosity, LapRecord, RecentWinner } from '../models/circuit.model';
import { httpsUrl } from './source.utils';
import { foldText } from './text.utils';

/** The full name ("Autódromo José Carlos Pace") when there is one, else the short name. */
export const circuitTitle = (c: Pick<Circuit, 'name' | 'description'>): string =>
  c.description?.trim() || c.name?.trim() || '';

const inRange = (value: number | null | undefined, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= max;

export function hasValidCoordinates(latitude: number | null | undefined, longitude: number | null | undefined): boolean {
  return inRange(latitude, 90) && inRange(longitude, 180);
}

export function mapUrl(c: Pick<Circuit, 'latitude' | 'longitude'>): string | null {
  const { latitude: lat, longitude: lon } = c;
  if (!hasValidCoordinates(lat, lon)) return null;
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=14/${lat}/${lon}`;
}

export function googleMapsUrl(c: Pick<Circuit, 'latitude' | 'longitude'>): string | null {
  const { latitude: lat, longitude: lon } = c;
  if (!hasValidCoordinates(lat, lon)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

export const circuitPlace = (c: { city?: string | null; country?: string | null }): string =>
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
  /** Every spelling seen for this category, so "F1" and "Fórmula 1" share one tab. */
  aliases: string[];
}

type CategoryNamed = Pick<LapRecord, 'category' | 'categoryShort'>;

const UNNAMED_CATEGORY = 'Geral';
const F1 = 'f1';

const CATEGORY_SYNONYMS: Record<string, string> = {
  'formula 1': F1, 'formula1': F1, 'formula one': F1,
  'moto gp': 'motogp',
  'indy': 'indycar', 'indy car': 'indycar', 'indycar series': 'indycar', 'ntt indycar series': 'indycar',
  'stockcar': 'stock car', 'stock car pro series': 'stock car', 'stock car brasil': 'stock car', 'scps': 'stock car',
};

/** Same key for "F1", "Fórmula 1" and "FORMULA1"; "STOCK_CAR" and "Stock Car". */
export function categoryKey(category: string | null | undefined): string {
  const folded = foldText(category).replace(/[\s_-]+/g, ' ');
  return CATEGORY_SYNONYMS[folded] ?? folded;
}

const aliasesOf = ({ category, categoryShort }: CategoryNamed): string[] => {
  const aliases = [categoryKey(categoryShort), categoryKey(category)].filter(Boolean);
  return aliases.length ? [...new Set(aliases)] : [''];
};

export const inCategory = (tab: CategoryTab, entry: CategoryNamed): boolean =>
  aliasesOf(entry).some(alias => tab.aliases.includes(alias));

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

const fullerName = (current: string, candidate: string): string =>
  candidate.length > current.length ? candidate : current;

/** Only categories with a record or a winner, F1 first, then in the order the API sent them; the tab shows the fullest name seen. */
export function categoryTabsOf(c: Parameters<typeof lapRecordsOf>[0] & Pick<Circuit, 'recentWinners'>): CategoryTab[] {
  const tabs: CategoryTab[] = [];
  for (const entry of [...lapRecordsOf(c), ...recentWinnersOf(c)]) {
    const name = entry.category?.trim() ?? '';
    const tab = tabs.find(t => inCategory(t, entry));
    if (tab) {
      tab.aliases = [...new Set([...tab.aliases, ...aliasesOf(entry)])];
      tab.label = fullerName(tab.label, name);
    } else {
      const aliases = aliasesOf(entry);
      tabs.push({ key: aliases[0], label: name, aliases });
    }
  }
  return tabs
    .map(t => ({ ...t, label: t.label || UNNAMED_CATEGORY }))
    .sort((a, b) => Number(b.aliases.includes(F1)) - Number(a.aliases.includes(F1)));
}

type CircuitResultsSource = Parameters<typeof categoryTabsOf>[0];

export interface CategoryResults {
  record: LapRecord | null;
  winners: RecentWinner[];
}

export const resultsIn = (c: CircuitResultsSource, tab: CategoryTab): CategoryResults => ({
  record: lapRecordsOf(c).find(r => inCategory(tab, r)) ?? null,
  winners: recentWinnersOf(c).filter(w => inCategory(tab, w)),
});

/** The race category's record and winners, matched by its name or short key; null when the circuit has none for it. */
export function resultsForCategory(c: CircuitResultsSource,
  category: { name?: string | null; categoryShort?: string | null } | null | undefined): CategoryResults | null {
  const race = { category: category?.name ?? '', categoryShort: category?.categoryShort };
  if (!categoryKey(race.category) && !categoryKey(race.categoryShort)) return null;
  const tab = categoryTabsOf(c).find(t => inCategory(t, race));
  return tab ? resultsIn(c, tab) : null;
}

/** Matches the name, the full name, the city or the country, ignoring accents and case. */
export function circuitMatches(c: Pick<Circuit, 'name' | 'description' | 'city' | 'country'>, query: string): boolean {
  const term = foldText(query);
  return !term || [c.name, c.description, c.city, c.country].some(field => foldText(field).includes(term));
}
