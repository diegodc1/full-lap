import { onlyListed, summarize, toRequest, withDecision, withName } from './decisions';
import { Proposal, ProposalAction } from './import.model';

const proposal = (id: string, action: ProposalAction, name: string): Proposal => ({
  id,
  category: 'FORMULA1',
  seasonYear: 2027,
  action,
  status: 'PENDING',
  eventId: null,
  before: action === 'NEW' ? null : { name, location: null, dateInitial: '', dateFinal: '', sessions: [] },
  after: action === 'REMOVED' ? null : { name, location: null, dateInitial: '', dateFinal: '', sessions: [] },
  createdAt: '',
  decidedAt: null,
});

describe('decisions', () => {
  const list = [proposal('a', 'NEW', 'GP A'), proposal('b', 'CHANGED', 'GP B'), proposal('c', 'REMOVED', 'GP C')];

  it('sets and clears picks', () => {
    const picked = withDecision(new Map(), ['a', 'b'], 'APPROVE');
    expect([...withDecision(picked, ['a'], null)]).toEqual([['b', 'APPROVE']]);
  });

  it('sends a new name only with an approval', () => {
    const drafts = new Map([['a', 'APPROVE' as const], ['b', 'REJECT' as const]]);
    const names = new Map([['a', 'GP Novo'], ['b', 'ignorado']]);
    expect(toRequest(drafts, names)).toEqual({ approve: [{ id: 'a', name: 'GP Novo' }], reject: ['b'] });
  });

  it('groups the summary by what reaches the database', () => {
    const drafts = withDecision(withDecision(new Map(), ['a', 'c'], 'APPROVE'), ['b'], 'REJECT');
    const summary = summarize(list, drafts, new Map([['a', 'GP Novo']]));
    expect(summary).toEqual({
      added: ['GP Novo · Fórmula 1 2027'],
      changed: [],
      removed: ['GP C · Fórmula 1 2027'],
      rejected: ['GP B · Fórmula 1 2027'],
    });
  });

  it('sends the source pick with the approval', () => {
    const drafts = new Map([['a', 'APPROVE' as const]]);
    const choices = new Map([['a', { base: 's1', fields: { location: 's2' } }]]);
    expect(toRequest(drafts, new Map(), choices).approve).toEqual([
      { id: 'a', merge: { base: 's1', fields: { location: 's2' } } },
    ]);
  });

  it('forgets a name put back to the original', () => {
    expect(withName(new Map([['a', 'GP Novo']]), 'a', undefined).size).toBe(0);
  });

  it('forgets picks for proposals that left the list', () => {
    const drafts = withDecision(new Map(), ['a', 'gone'], 'REJECT');
    expect([...onlyListed(drafts, list).keys()]).toEqual(['a']);
  });
});
