import { Drafts, eventName } from './decisions';
import { Decision, Proposal, ProposalAction } from './import.model';
import { categoryLabel } from './import-labels';

export interface CategoryGroup {
  category: string;
  label: string;
  proposals: Proposal[];
}

export interface ReviewStats {
  total: number;
  byAction: Record<ProposalAction, number>;
  approving: number;
  rejecting: number;
}

/** Proposals by category, in the order categories first appear, each by event date. */
export function groupByCategory(proposals: Proposal[]): CategoryGroup[] {
  const groups = new Map<string, Proposal[]>();
  for (const p of proposals) groups.set(p.category, [...(groups.get(p.category) ?? []), p]);
  return [...groups].map(([category, list]) => ({
    category,
    label: categoryLabel(category),
    proposals: [...list].sort((a, b) => eventDate(a).localeCompare(eventDate(b)) || eventName(a).localeCompare(eventName(b))),
  }));
}

export function reviewStats(proposals: Proposal[], drafts: Drafts): ReviewStats {
  const byAction: Record<ProposalAction, number> = { NEW: 0, CHANGED: 0, REMOVED: 0 };
  proposals.forEach(p => byAction[p.action]++);
  const picks = [...drafts.values()];
  return {
    total: proposals.length,
    byAction,
    approving: picks.filter(d => d === 'APPROVE').length,
    rejecting: picks.filter(d => d === 'REJECT').length,
  };
}

/** The tally of the confirm bar for proposals that are all just approved or rejected. */
export function draftStats(total: number, picks: Iterable<Decision>): ReviewStats {
  const list = [...picks];
  return {
    total,
    byAction: { NEW: 0, CHANGED: total, REMOVED: 0 },
    approving: list.filter(d => d === 'APPROVE').length,
    rejecting: list.filter(d => d === 'REJECT').length,
  };
}

/** 1 Buscar while there is nothing to review, 2 Revisar until every proposal has a pick, then 3 Confirmar. */
export function currentStep(total: number, decided: number): 1 | 2 | 3 {
  if (total === 0) return 1;
  return decided < total ? 2 : 3;
}

const eventDate = (p: Proposal) => (p.after ?? p.before)?.dateInitial ?? '';
