export type ProposalAction = 'NEW' | 'CHANGED' | 'REMOVED';
export type ProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';
export type RunStatus = 'RUNNING' | 'SUCCESS' | 'FAILED';
export type Decision = 'APPROVE' | 'REJECT';
export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';
export type CompareStatus = 'AGREE' | 'DIFFER' | 'MISSING';

/** Session time in Brasília time, as `yyyy-MM-ddTHH:mm:ss`. */
export interface SessionSnapshot {
  name: string;
  type: string;
  datetime: string;
  /** The time as the source shows it, with no zone. */
  sourceLocal?: string | null;
}

export type ZoneCertainty = 'CONFIRMED' | 'UNCERTAIN';

/** The zone a source shows its times in. `id` is the guess when `certainty` is UNCERTAIN. */
export interface SourceZone {
  id: string | null;
  certainty: ZoneCertainty;
  trackZoneId: string | null;
}

export interface EventSnapshot {
  name: string;
  circuit?: string | null;
  location: string | null;
  dateInitial: string;
  dateFinal: string;
  sessions: SessionSnapshot[];
  divergences?: string[];
  sourceZone?: SourceZone | null;
}

export interface Proposal {
  id: string;
  category: string;
  seasonYear: number;
  action: ProposalAction;
  status: ProposalStatus;
  eventId: string | null;
  before: EventSnapshot | null;
  after: EventSnapshot | null;
  createdAt: string;
  decidedAt: string | null;
  sources?: ProposalSource[];
  comparison?: Comparison | null;
  divergences?: string[];
  suggestedSourceKey?: string | null;
}

/** Where a proposal came from: a connector plus a site. */
export interface ProposalSource {
  sourceKey: string;
  label: string;
  url: string | null;
  confidence: Confidence;
  fetchedAt: string;
  snapshot: EventSnapshot | null;
}

/**
 * `field` is a snapshot key, or `session:RACE#1` for the type and its order.
 * `values` by source key; null when that source lacks the field.
 */
export interface FieldComparison {
  field: string;
  status: CompareStatus;
  values: Record<string, string | null>;
  name?: string;
}

export interface Comparison {
  fields: FieldComparison[];
  sessions: FieldComparison[];
  divergences?: string[];
  fieldOrigins?: Record<string, string>;
}

/** A whole source, or a base source with some fields taken from others. */
export interface ApproveItem {
  id: string;
  name?: string;
  sourceKey?: string;
  merge?: { base: string; fields: Record<string, string> };
  sourceZone?: string;
}

export interface ImportRunWarning {
  category: string;
  source: string;
  message: string;
}

export interface ImportRun {
  id: string;
  source: string;
  status: RunStatus;
  startedAt: string;
  finishedAt: string | null;
  proposalsCreated: number | null;
  error: string | null;
  notes?: string | null;
  warnings?: ImportRunWarning[] | null;
  categories: string[];
}

export type ImportSourceKey = 'official' | 'sportstimes' | 'gemini';

export interface ImportCategoryAiSettings {
  enabled: boolean;
  referenceUrls: string[];
  lastSearchAt: string | null;
  availableAt: string | null;
}

/** A category the import can search, with its available sources and AI lock info. */
export interface ImportCategory {
  category: string;
  name: string;
  source: string | null;
  sources?: string[];
  searchable?: boolean;
  ai?: ImportCategoryAiSettings | null;
}

export interface RunImportRequest {
  categories: string[];
  year?: number | null;
  sources?: string[];
  force?: boolean;
}

export interface LockedCategoryInfo {
  category: string;
  lastSearchAt: string | null;
  availableAt: string | null;
}

/** `name` renames a new event. Applied in one transaction. */
/** Body of a 404 or 409 from decide. */
export interface DecideError {
  proposalId?: string;
  message?: string;
}

export interface DecideRequest {
  approve: ApproveItem[];
  reject: string[];
}
