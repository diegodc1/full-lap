import { Proposal, ProposalSource } from './import.model';
import { approveFields, compareRows, defaultChoice, preview, withField } from './sources';

const source = (key: string, dateInitial: string, race: string | null): ProposalSource => ({
  sourceKey: key,
  label: key,
  url: `https://${key}`,
  confidence: 'HIGH',
  fetchedAt: '',
  snapshot: {
    name: `GP ${key}`,
    location: 'Interlagos',
    dateInitial,
    dateFinal: '2026-04-12',
    sessions: [
      { name: 'Classificação', type: 'QUALIFYING', datetime: '2026-04-11T14:00:00' },
      ...(race ? [{ name: 'Corrida', type: 'RACE', datetime: race }] : []),
    ],
  },
});

const proposal: Proposal = {
  id: 'p',
  category: 'STOCK_CAR',
  seasonYear: 2026,
  action: 'NEW',
  status: 'PENDING',
  eventId: null,
  before: null,
  after: null,
  createdAt: '',
  decidedAt: null,
  sources: [source('a.com', '2026-04-10', '2026-04-12T13:00:00'), source('b.com', '2026-04-11', '2026-04-12T14:00:00')],
  suggestedSourceKey: 'b.com',
  comparison: {
    fields: [{ field: 'dateInitial', status: 'DIFFER', values: { 'a.com': '2026-04-10', 'b.com': '2026-04-11' } }],
    sessions: [{ key: 'RACE#1', type: 'RACE', name: 'Corrida', status: 'DIFFER', values: { 'a.com': '2026-04-12T13:00', 'b.com': null } }],
  },
};

describe('sources', () => {
  it('starts from the suggested source', () => {
    expect(defaultChoice(proposal)).toEqual({ base: 'b.com', fields: {} });
  });

  it('keeps only the fields that differ from the base', () => {
    const merged = withField(defaultChoice(proposal), 'dateInitial', 'a.com');
    expect(merged.fields).toEqual({ dateInitial: 'a.com' });
    expect(withField(merged, 'dateInitial', 'b.com').fields).toEqual({});
  });

  it('sends the whole source or the merge', () => {
    expect(approveFields(defaultChoice(proposal))).toEqual({ sourceKey: 'b.com' });
    expect(approveFields(withField(defaultChoice(proposal), 'session:RACE#1', 'a.com'))).toEqual({
      merge: { base: 'b.com', fields: { 'session:RACE#1': 'a.com' } },
    });
  });

  it('previews the merge field by field and session by session', () => {
    const choice = withField(withField(defaultChoice(proposal), 'dateInitial', 'a.com'), 'session:RACE#1', 'a.com');
    const result = preview(proposal, choice);
    expect(result.dateInitial).toBe('2026-04-10');
    expect(result.sessions.map(s => s.datetime)).toEqual(['2026-04-11T14:00:00', '2026-04-12T13:00:00']);
  });

  it('formats dates and session times for the rows', () => {
    const rows = compareRows(proposal.comparison!);
    expect(rows.map(r => [r.key, r.label, r.values['a.com'], r.values['b.com']])).toEqual([
      ['dateInitial', 'Início', '10/04/2026', '11/04/2026'],
      ['session:RACE#1', 'Corrida', '12/04 13:00', null],
    ]);
  });
});
