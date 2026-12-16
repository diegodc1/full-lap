export interface MapCircuit {
  id: string;
  slug?: string | null;
  name: string;
  city?: string | null;
  country?: string | null;
  countryCode?: string | null;
  stateCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  layoutImageUrl?: string | null;
  pathImage?: string | null;
  length?: number | null;
  qtdCurves?: number | null;
  lapRecordTime?: string | null;
  lapRecordDriver?: string | null;
  lapRecordYear?: number | null;
}

export interface MapEvent {
  id: string;
  slug?: string | null;
  name: string;
  dateInitial: string;
  dateFinal: string;
  city?: string | null;
  country?: string | null;
  countryCode?: string | null;
  stateCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  approximate?: boolean | null;
  categoryId: string;
  circuitId?: string | null;
}

export interface MapRegion {
  countryCode: string;
  stateCode?: string | null;
}

export interface MapCategory {
  id: string;
  name: string;
  shortName?: string | null;
  color?: string | null;
  secondaryColor?: string | null;
  imageUrl?: string | null;
  eventCount: number;
  regions: MapRegion[];
}

export interface MapData {
  circuits: MapCircuit[];
  events: MapEvent[];
  categories: MapCategory[];
}

export type MapMode = 'circuits' | 'races' | 'categories';

export interface MapPinItem {
  id: string;
  kind: 'circuit' | 'race';
  title: string;
  subtitle?: string | null;
  latitude: number;
  longitude: number;
  color: string;
  secondaryColor?: string | null;
  approximate: boolean;
  categoryId?: string | null;
  categoryName?: string | null;
  categoryShort?: string | null;
  circuit?: MapCircuit;
  event?: MapEvent;
}

export interface MapRegionPaint {
  countryCode: string;
  stateCode: string | null;
  colors: string[];
  categoryIds: string[];
}

export interface MapRegionRace {
  event: MapEvent;
  category: MapCategory | null;
}

export interface MapRegionSelection {
  countryCode: string;
  stateCode: string | null;
  regionName: string;
  categories: MapCategory[];
  racesKind: 'upcoming' | 'season';
  races: MapRegionRace[];
}

export type MapSelection =
  | { kind: 'circuit'; circuit: MapCircuit; category?: MapCategory | null }
  | { kind: 'race'; event: MapEvent; circuit?: MapCircuit | null; category?: MapCategory | null }
  | { kind: 'region'; region: MapRegionSelection };
