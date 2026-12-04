import { DecideRequest, Decision, Proposal, ProposalAction } from './import.model';
import { categoryLabel } from './import-labels';

/** Decisions picked on screen and not saved yet, by proposal id. */
export type Drafts = ReadonlyMap<string, Decision>;
/** New names for NEW events, by proposal id. */
export type Names = ReadonlyMap<string, string>;

export interface Summary {
  added: string[];
  changed: string[];
  removed: string[];
  rejected: string[];
}

export const eventName = (p: Proposal) => (p.after ?? p.before)?.name ?? '';

/** `decision` null clears the pick. */
export function withDecision(drafts: Drafts, ids: string[], decision: Decision | null): Drafts {
  const next = new Map(drafts);
  ids.forEach(id => (decision ? next.set(id, decision) : next.delete(id)));
  return next;
}

/** `name` undefined keeps the event's own name. */
export function withName(names: Names, id: string, name: string | undefined): Names {
  const next = new Map(names);
  if (name) next.set(id, name);
  else next.delete(id);
  return next;
}

/** Drops picks for proposals no longer listed. */
export function onlyListed<T>(map: ReadonlyMap<string, T>, proposals: Proposal[]): ReadonlyMap<string, T> {
  const ids = new Set(proposals.map(p => p.id));
  return new Map([...map].filter(([id]) => ids.has(id)));
}

export function toRequest(drafts: Drafts, names: Names): DecideRequest {
  const ids = (decision: Decision) => [...drafts].filter(([, d]) => d === decision).map(([id]) => id);
  return {
    approve: ids('APPROVE').map(id => (names.has(id) ? { id, name: names.get(id) } : { id })),
    reject: ids('REJECT'),
  };
}

export function summarize(proposals: Proposal[], drafts: Drafts, names: Names): Summary {
  const summary: Summary = { added: [], changed: [], removed: [], rejected: [] };
  for (const p of proposals) {
    const decision = drafts.get(p.id);
    if (!decision) continue;
    const label = `${names.get(p.id) ?? eventName(p)} · ${categoryLabel(p.category)} ${p.seasonYear}`;
    group(summary, decision, p.action).push(label);
  }
  return summary;
}

function group(summary: Summary, decision: Decision, action: ProposalAction): string[] {
  if (decision === 'REJECT') return summary.rejected;
  return { NEW: summary.added, CHANGED: summary.changed, REMOVED: summary.removed }[action];
}
