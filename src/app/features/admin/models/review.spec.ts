import { Proposal, ProposalAction } from './import.model';
import { currentStep, groupByCategory, reviewStats } from './review';

const p = (id: string, category: string, action: ProposalAction, date: string): Proposal => ({
  id,
  category,
  seasonYear: 2026,
  action,
  status: 'PENDING',
  eventId: null,
  before: null,
  after: { name: id, location: null, dateInitial: date, dateFinal: date, sessions: [] },
  createdAt: '',
  decidedAt: null,
});

describe('review', () => {
  const list = [p('c', 'FORMULA_INDY', 'NEW', '2026-08-01'), p('a', 'FORMULA1', 'CHANGED', '2026-05-01'), p('b', 'FORMULA_INDY', 'REMOVED', '2026-03-01')];

  it('groups by category in order of appearance, each by date', () => {
    expect(groupByCategory(list).map(g => [g.label, g.proposals.map(x => x.id)])).toEqual([
      ['Fórmula Indy', ['b', 'c']],
      ['Fórmula 1', ['a']],
    ]);
  });

  it('counts actions and picks', () => {
    const stats = reviewStats(list, new Map([['a', 'APPROVE' as const], ['b', 'REJECT' as const]]));
    expect(stats).toEqual({ total: 3, byAction: { NEW: 1, CHANGED: 1, REMOVED: 1 }, approving: 1, rejecting: 1 });
  });

  it('moves through the three steps', () => {
    expect([currentStep(0, 0), currentStep(3, 1), currentStep(3, 3)]).toEqual([1, 2, 3]);
  });
});
