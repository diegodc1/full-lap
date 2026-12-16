export interface Circuit {
  id?: string;
  name: string;
  slug?: string | null;
  description: string;
  length: number;
  yearInauguration: number;
  qtdCurves: number;
  country: string;
  countryCode?: string | null;
  stateCode?: string | null;
  pathImage: string;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  lapRecordTime?: string | null;
  lapRecordDriver?: string | null;
  lapRecordYear?: number | null;
  lapRecordCategory?: string | null;
  infoSourceName?: string | null;
  infoSourceUrl?: string | null;
  infoUpdatedAt?: string | null;
  layoutImageUrl?: string | null;
  photoUrl?: string | null;
  photoCredit?: string | null;
  photoLicense?: string | null;
  photoSourceUrl?: string | null;
  layoutCredit?: string | null;
  layoutLicense?: string | null;
  layoutSourceUrl?: string | null;
  wikidataId?: string | null;
  curiosities?: CircuitCuriosity[] | null;
  recentWinners?: RecentWinner[] | null;
  lapRecords?: LapRecord[] | null;
}

/** The light form GET /circuits?view=summary sends for lists: enough for a card, the search and the sitemap. */
export type CircuitSummary = Pick<Circuit, 'id' | 'name' | 'slug' | 'description' | 'city' | 'country' | 'pathImage'
  | 'layoutImageUrl' | 'photoUrl' | 'photoCredit' | 'photoLicense' | 'photoSourceUrl' | 'infoUpdatedAt'>;

export interface CircuitCuriosity {
  text: string;
  sourceUrl: string;
}

export interface RecentWinner {
  year: number;
  category: string;
  categoryShort?: string | null;
  driver: string;
}

export interface LapRecord {
  category: string;
  categoryShort?: string | null;
  time: string;
  driver?: string | null;
  year?: number | null;
  sourceUrl?: string | null;
}
