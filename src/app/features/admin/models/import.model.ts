export type ProposalAction = 'NEW' | 'CHANGED' | 'REMOVED';
export type ProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';
export type RunStatus = 'RUNNING' | 'SUCCESS' | 'FAILED';
export type Decision = 'APPROVE' | 'REJECT';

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
}

export interface DecideRequest {
  approve: { id: string; name?: string }[];
  reject: string[];
}
