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
  categories?: string[] | null;
}

/** A category the import can search. */
export interface ImportCategory {
  code: string;
  name: string;
}

/** `name` renames a new event; only sent with APPROVE. */
export interface ProposalDecision {
  id: string;
  decision: Decision;
  name?: string;
}

export interface DecisionResult {
  approved: number;
  rejected: number;
}

/** Body of a 404 or 409 from the decisions call. */
export interface DecisionError {
  proposalId?: string;
  message?: string;
}
