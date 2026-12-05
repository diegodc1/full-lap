import { DiffRow } from './snapshot-diff';
import { ProposalAction } from './import.model';

export type LineState = 'same' | 'changed' | 'added' | 'removed';

export interface ChangeLine {
  label: string;
  old: string;
  now: string;
  state: LineState;
  session: boolean;
}

/**
 * What a card shows: a new event's sessions (its place and dates head the card),
 * a removed one struck through, and for a change only what changes (or everything, with `all`).
 */
export function changeLines(rows: DiffRow[], action: ProposalAction, all = false): ChangeLine[] {
  return rows.filter(r => shows(r, action, all)).map(r => ({
    label: r.label,
    old: r.before,
    now: r.after,
    session: r.session,
    state: stateOf(r, action),
  }));
}

/** Rows of a change that stay the same, left out of the card. */
export function unchangedCount(rows: DiffRow[]): number {
  return rows.filter(r => !r.changed && !isName(r)).length;
}

function shows(r: DiffRow, action: ProposalAction, all: boolean): boolean {
  if (isName(r)) return action === 'CHANGED' && r.changed;
  if (action === 'NEW') return all || r.session;
  return action !== 'CHANGED' || all || r.changed;
}

function stateOf(r: DiffRow, action: ProposalAction): LineState {
  if (action === 'REMOVED') return 'removed';
  if (action === 'NEW' || !r.changed) return 'same';
  if (!r.before) return 'added';
  return r.after ? 'changed' : 'removed';
}

const isName = (r: DiffRow) => !r.session && r.label === 'Nome';
