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
}

export interface EventSnapshot {
  name: string;
  location: string | null;
  dateInitial: string;
  dateFinal: string;
  sessions: SessionSnapshot[];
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
}

/** A whole source, or a base source with some fields taken from others. */
export interface ApproveItem {
  id: string;
  name?: string;
  sourceKey?: string;
  merge?: { base: string; fields: Record<string, string> };
}

export interface ImportRun {
  id: string;
  source: string;
  status: RunStatus;
  startedAt: string;
  finishedAt: string | null;
  proposalsCreated: number | null;
  error: string | null;
  categories: string[];
}

/** A category the import can search. */
export interface ImportCategory {
  category: string;
  name: string;
  source: string;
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
