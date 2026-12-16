import type { Feature, FeatureCollection, Geometry, Point } from 'geojson';
import {
  MapCategory,
  MapCircuit,
  MapData,
  MapEvent,
  MapPinItem,
  MapRegionPaint,
  MapRegionRace,
} from '../models/map.model';
import { hasValidCoordinates } from './circuit.utils';
import { isPastDay } from './date.utils';

export const DEFAULT_PIN_COLOR = '#2459D6';
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

/** Normalizes any CSS color from the API, falling back to FullLap accent blue. */
export function safeHexColor(color: string | null | undefined, fallback = DEFAULT_PIN_COLOR): string {
  const value = color?.trim() ?? '';
  return HEX_COLOR.test(value) ? value : fallback;
}

export function normalizeRegionCode(code: string | null | undefined): string {
  return (code ?? '').trim().toUpperCase();
}

export function regionKey(countryCode: string | null | undefined, stateCode?: string | null): string {
  const country = normalizeRegionCode(countryCode);
  const state = normalizeRegionCode(stateCode);
  return country === 'BR' && state ? `BR-${state}` : country;
}

export function filterMapEvents(
  events: readonly MapEvent[],
  selectedCategoryIds: ReadonlySet<string>,
  onlyUpcoming: boolean,
  now = new Date()
): MapEvent[] {
  return events.filter(event => {
    if (selectedCategoryIds.size > 0 && !selectedCategoryIds.has(event.categoryId)) {
      return false;
    }
    if (onlyUpcoming && isPastDay(event.dateFinal, now)) {
      return false;
    }
    return true;
  });
}

/** In Circuits mode, keeps circuits linked to at least one matching event when category filters are active. */
export function filterMapCircuits(
  circuits: readonly MapCircuit[],
  events: readonly MapEvent[],
  selectedCategoryIds: ReadonlySet<string>
): MapCircuit[] {
  if (selectedCategoryIds.size === 0) return [...circuits];
  const allowedIds = new Set(
    events
      .filter(e => selectedCategoryIds.has(e.categoryId) && e.circuitId)
      .map(e => e.circuitId as string)
  );
  return circuits.filter(c => allowedIds.has(c.id));
}

export function categoryByIdMap(categories: readonly MapCategory[]): Map<string, MapCategory> {
  return new Map(categories.map(c => [c.id, c]));
}

export function primaryCategoryForCircuit(
  circuitId: string,
  events: readonly MapEvent[],
  categoriesById: ReadonlyMap<string, MapCategory>,
  selectedCategoryIds: ReadonlySet<string>
): MapCategory | null {
  const matchingEvent = events.find(e =>
    e.circuitId === circuitId
    && (selectedCategoryIds.size === 0 || selectedCategoryIds.has(e.categoryId))
  );
  if (!matchingEvent) return null;
  return categoriesById.get(matchingEvent.categoryId) ?? null;
}

export function circuitPinsFromData(
  data: MapData,
  selectedCategoryIds: ReadonlySet<string>
): MapPinItem[] {
  const byCategory = categoryByIdMap(data.categories);
  const circuits = filterMapCircuits(data.circuits, data.events, selectedCategoryIds);
  const pins: MapPinItem[] = [];

  for (const circuit of circuits) {
    if (!hasValidCoordinates(circuit.latitude, circuit.longitude)) continue;
    const category = primaryCategoryForCircuit(circuit.id, data.events, byCategory, selectedCategoryIds);
    pins.push({
      id: `circuit:${circuit.id}`,
      kind: 'circuit',
      title: circuit.name,
      subtitle: [circuit.city, circuit.country].filter(Boolean).join(', ') || null,
      latitude: circuit.latitude as number,
      longitude: circuit.longitude as number,
      color: safeHexColor(category?.color),
      secondaryColor: category?.secondaryColor ? safeHexColor(category.secondaryColor) : null,
      approximate: false,
      categoryId: category?.id ?? null,
      categoryName: category?.name ?? null,
      categoryShort: category?.shortName ?? null,
      circuit,
    });
  }
  return pins;
}

export function racePinsFromData(
  data: MapData,
  selectedCategoryIds: ReadonlySet<string>,
  onlyUpcoming: boolean,
  now = new Date()
): MapPinItem[] {
  const byCategory = categoryByIdMap(data.categories);
  const filtered = filterMapEvents(data.events, selectedCategoryIds, onlyUpcoming, now);
  const pins: MapPinItem[] = [];

  for (const event of filtered) {
    if (!hasValidCoordinates(event.latitude, event.longitude)) continue;
    const category = byCategory.get(event.categoryId);
    pins.push({
      id: `race:${event.id}`,
      kind: 'race',
      title: event.name,
      subtitle: [event.city, event.country].filter(Boolean).join(', ') || null,
      latitude: event.latitude as number,
      longitude: event.longitude as number,
      color: safeHexColor(category?.color),
      secondaryColor: category?.secondaryColor ? safeHexColor(category.secondaryColor) : null,
      approximate: Boolean(event.approximate),
      categoryId: category?.id ?? event.categoryId,
      categoryName: category?.name ?? null,
      categoryShort: category?.shortName ?? null,
      event,
    });
  }
  return pins;
}

export function pinsToGeoJson(pins: readonly MapPinItem[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: pins.map(pin => ({
      type: 'Feature',
      id: pin.id,
      properties: {
        pinId: pin.id,
        kind: pin.kind,
        title: pin.title,
        subtitle: pin.subtitle ?? '',
        color: pin.color,
        approximate: pin.approximate ? 1 : 0,
        categoryShort: pin.categoryShort ?? '',
      },
      geometry: {
        type: 'Point',
        coordinates: [pin.longitude, pin.latitude],
      },
    })),
  };
}

const SPIDER_PIN_SPACING_PX = 30;
const SPIDER_MIN_RADIUS_PX = 34;

/** Pixel offsets that fan `count` pins out on a circle around the spot they share, first one on top. */
export function spiderOffsets(count: number): [number, number][] {
  const radius = Math.max(SPIDER_MIN_RADIUS_PX, (SPIDER_PIN_SPACING_PX * count) / (2 * Math.PI));
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

/**
 * Computes painted countries and Brazilian states (UF only inside BR; countries everywhere else).
 * Multiple categories targeting the same country/UF keep their ordered distinct colors for stripe rendering.
 */
export function buildRegionPaints(
  categories: readonly MapCategory[],
  selectedCategoryIds: ReadonlySet<string>
): MapRegionPaint[] {
  const active = selectedCategoryIds.size > 0
    ? categories.filter(c => selectedCategoryIds.has(c.id))
    : categories;

  const grouped = new Map<string, { countryCode: string; stateCode: string | null; colors: string[]; categoryIds: string[] }>();

  for (const cat of active) {
    const color = safeHexColor(cat.color);
    for (const reg of cat.regions ?? []) {
      const countryCode = normalizeRegionCode(reg.countryCode);
      if (!countryCode) continue;
      // States are only colored for Brazil; other countries always color the whole country.
      const stateCode = countryCode === 'BR' && normalizeRegionCode(reg.stateCode)
        ? normalizeRegionCode(reg.stateCode)
        : null;
      const key = regionKey(countryCode, stateCode);
      const entry = grouped.get(key) ?? { countryCode, stateCode, colors: [], categoryIds: [] };
      if (!entry.categoryIds.includes(cat.id)) {
        entry.categoryIds.push(cat.id);
      }
      if (!entry.colors.includes(color)) {
        entry.colors.push(color);
      }
      grouped.set(key, entry);
    }
  }

  return [...grouped.values()];
}

export function stripePatternId(colors: readonly string[]): string {
  return `stripe-${colors.map(c => c.replace('#', '').toLowerCase()).join('-')}`;
}

export function decoratePolygonGeoJson(
  geojson: FeatureCollection<Geometry>,
  paints: readonly MapRegionPaint[],
  scope: 'world' | 'brazil-states'
): FeatureCollection<Geometry> {
  const byKey = new Map<string, MapRegionPaint>();
  for (const paint of paints) {
    if (scope === 'world' && paint.countryCode === 'BR' && paint.stateCode) continue;
    if (scope === 'brazil-states' && !(paint.countryCode === 'BR' && paint.stateCode)) continue;
    byKey.set(regionKey(paint.countryCode, paint.stateCode), paint);
  }

  const features: Feature<Geometry>[] = [];
  for (const feature of geojson.features) {
    const props = (feature.properties ?? {}) as Record<string, unknown>;
    const cc = normalizeRegionCode(String(props['countryCode'] ?? ''));
    const sc = scope === 'brazil-states' ? normalizeRegionCode(String(props['stateCode'] ?? '')) : null;
    if (scope === 'world' && cc === 'BR') {
      // Whole-BR paint applies only if a category lacks UF specificity; Brazil UF layer paints states above it.
      const paint = byKey.get('BR');
      features.push(applyPaintProps(feature, paint));
      continue;
    }
    const paint = byKey.get(regionKey(cc, sc));
    features.push(applyPaintProps(feature, paint));
  }

  return { type: 'FeatureCollection', features };
}

function applyPaintProps(feature: Feature<Geometry>, paint?: MapRegionPaint): Feature<Geometry> {
  const colors = paint?.colors ?? [];
  const multi = colors.length > 1;
  return {
    ...feature,
    properties: {
      ...(feature.properties ?? {}),
      hasPaint: colors.length > 0 ? 1 : 0,
      fillColor: colors[0] ?? 'transparent',
      fillPattern: multi ? stripePatternId(colors) : '',
      categoryIds: (paint?.categoryIds ?? []).join(','),
    },
  };
}

export function categoriesForRegion(
  categories: readonly MapCategory[],
  countryCode: string,
  stateCode?: string | null
): MapCategory[] {
  const targetCountry = normalizeRegionCode(countryCode);
  const targetState = targetCountry === 'BR' ? normalizeRegionCode(stateCode) : '';
  return categories.filter(cat =>
    (cat.regions ?? []).some(reg => {
      const cc = normalizeRegionCode(reg.countryCode);
      const sc = normalizeRegionCode(reg.stateCode);
      if (cc !== targetCountry) return false;
      if (targetCountry === 'BR' && targetState) {
        return sc === targetState || sc === '';
      }
      return true;
    })
  );
}

export interface RegionRacesResult {
  kind: 'upcoming' | 'season';
  races: MapRegionRace[];
}

/**
 * Returns future races in chronological order when any exist for the clicked region;
 * otherwise returns all season races in that region sorted from most recent to oldest.
 */
export function regionRaces(
  events: readonly MapEvent[],
  categoriesById: ReadonlyMap<string, MapCategory>,
  selectedCategoryIds: ReadonlySet<string>,
  countryCode: string,
  stateCode?: string | null,
  now = new Date()
): RegionRacesResult {
  const targetCountry = normalizeRegionCode(countryCode);
  const targetState = targetCountry === 'BR' ? normalizeRegionCode(stateCode) : '';
  if (!targetCountry) return { kind: 'season', races: [] };

  const matching = events.filter(event => {
    if (selectedCategoryIds.size > 0 && !selectedCategoryIds.has(event.categoryId)) {
      return false;
    }
    const cc = normalizeRegionCode(event.countryCode);
    if (cc !== targetCountry) return false;
    if (targetCountry === 'BR' && targetState) {
      return normalizeRegionCode(event.stateCode) === targetState;
    }
    return true;
  });

  const toItem = (event: MapEvent): MapRegionRace => ({
    event,
    category: categoriesById.get(event.categoryId) ?? null,
  });

  const future = matching.filter(e => !isPastDay(e.dateFinal || e.dateInitial, now));
  if (future.length > 0) {
    return {
      kind: 'upcoming',
      races: [...future]
        .sort((a, b) =>
          (a.dateInitial || a.dateFinal).localeCompare(b.dateInitial || b.dateFinal)
          || a.name.localeCompare(b.name, 'pt-BR')
        )
        .map(toItem),
    };
  }

  return {
    kind: 'season',
    races: [...matching]
      .sort((a, b) =>
        (b.dateInitial || b.dateFinal).localeCompare(a.dateInitial || a.dateFinal)
        || a.name.localeCompare(b.name, 'pt-BR')
      )
      .map(toItem),
  };
}

/** Draws a crisp diagonal stripe tile so multi-category countries/states display every category color. */
export function renderStripePatternData(colors: readonly string[], size = 32): ImageData | null {
  if (typeof document === 'undefined' || colors.length < 2) return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const band = size / colors.length;
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-Math.PI / 4);
  const span = size * 2;
  for (let x = -span; x < span; x += band * colors.length) {
    colors.forEach((color, idx) => {
      ctx.fillStyle = color;
      ctx.fillRect(x + idx * band, -span, band + 0.5, span * 2);
    });
  }
  ctx.restore();
  return ctx.getImageData(0, 0, size, size);
}
