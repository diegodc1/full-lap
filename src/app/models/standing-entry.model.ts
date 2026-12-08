/** A row of the teams or manufacturers table. */
export interface StandingEntry {
  id: string;
  name: string;
  position: number;
  points: number | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
}

export type StandingTable = 'teams' | 'manufacturers';
