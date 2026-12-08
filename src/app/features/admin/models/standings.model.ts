export type StandingKind = 'DRIVERS' | 'TEAMS' | 'MANUFACTURERS';
export type StandingProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';
export type StandingChangeType = 'ADDED' | 'REMOVED' | 'CHANGED';

export interface StandingRow {
  position: number;
  name: string;
  team: string | null;
  points: number | null;
}

export interface StandingChange {
  type: StandingChangeType;
  name: string;
  positionBefore: number | null;
  positionAfter: number | null;
  pointsBefore: number | null;
  pointsAfter: number | null;
  teamBefore: string | null;
  teamAfter: string | null;
}

export interface StandingProposal {
  id: string;
  category: string;
  categoryName: string;
  seasonYear: number;
  kind: StandingKind;
  status: StandingProposalStatus;
  source: string;
  sourceUrl: string | null;
  createdAt: string;
  decidedAt: string | null;
  before: StandingRow[];
  after: StandingRow[];
  changes: StandingChange[];
}

export interface RunStandingsRequest {
  categories?: string[];
  year?: number;
}

export interface StandingsRunResult {
  proposalsCreated: number;
  unchanged: number;
  alreadyPending: number;
  alreadyRejected: number;
  warnings: string[];
}

export type StandingsReaderStatus = 'OFFICIAL' | 'SECONDARY' | 'NONE';

export interface StandingsReader {
  category: string;
  categoryName?: string | null;
  source: string | null;
  kinds: StandingKind[];
  url: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  status?: StandingsReaderStatus | null;
  reason?: string | null;
}
