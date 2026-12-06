import { Proposal, ProposalSource } from './import.model';
import { twoSourceProposal } from '../testing/source-proposal';
import { approveFields, compareRows, defaultChoice, preview, SourceChoice, wholeSource, withField } from './sources';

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
    sessions: [{ field: 'session:RACE#1', status: 'DIFFER', values: { 'a.com': '2026-04-12T13:00:00', 'b.com': null } }],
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
    const rows = compareRows(proposal);
    expect(rows.map(r => [r.key, r.label, r.values['a.com'], r.values['b.com']])).toEqual([
      ['dateInitial', 'Início', '10/04/2026', '11/04/2026'],
      ['session:RACE#1', 'Corrida', '12/04 13:00', null],
    ]);
  });

  describe('preview follows the choice', () => {
    const p = twoSourceProposal();
    const sessionTimes = (c: SourceChoice) => preview(p, c).sessions.map(s => `${s.name} ${s.datetime}`);

    it('shows every value the user picks, field by field', () => {
      for (const f of [...p.comparison!.fields, ...p.comparison!.sessions]) {
        for (const [key, value] of Object.entries(f.values)) {
          if (!value) continue;
          const result = preview(p, withField(defaultChoice(p), f.field, key));
          const shown = f.field.startsWith('session:')
            ? result.sessions.map(s => s.datetime)
            : [result[f.field as 'dateInitial' | 'dateFinal' | 'location']];
          expect(shown).withContext(`${f.field} from ${key}`).toContain(value);
        }
      }
    });

    it('takes two sessions of the same type from another source, in any order', () => {
      const first = withField(withField(defaultChoice(p), 'session:PRACTICE#2', 'b'), 'session:PRACTICE#1', 'b');
      const second = withField(withField(defaultChoice(p), 'session:PRACTICE#1', 'b'), 'session:PRACTICE#2', 'b');
      const expected = ['Treino Livre 1 2026-04-11T09:00:00', 'Treino Livre 2 2026-04-11T12:00:00', 'Corrida 2026-04-12T13:00:00'];
      expect(sessionTimes(first)).toEqual(expected);
      expect(sessionTimes(second)).toEqual(expected);
    });

    it('switches everything with the whole source, and back', () => {
      const b = preview(p, wholeSource('b'));
      expect([b.dateInitial, b.location]).toEqual(['2026-04-11', null]);
      expect(sessionTimes(wholeSource('b'))).toEqual([
        'Treino Livre 1 2026-04-11T09:00:00', 'Treino Livre 2 2026-04-11T12:00:00', 'Corrida 2026-04-12T14:00:00',
      ]);
      expect(preview(p, wholeSource('a'))).toEqual(preview(p, defaultChoice(p)));
    });

    it('previews exactly what Confirmar sends', () => {
      const choice = withField(wholeSource('b'), 'location', 'a');
      const sent = approveFields(choice);
      expect(sent).toEqual({ merge: { base: 'b', fields: { location: 'a' } } });
      const rebuilt = 'merge' in sent ? { base: sent.merge.base, fields: sent.merge.fields } : wholeSource(sent.sourceKey);
      expect(preview(p, rebuilt)).toEqual(preview(p, choice));
      expect(preview(p, choice).location).toBe('Interlagos');
    });
  });

  it('exposes official vs gemini divergences, fieldOrigins, circuit and name choices', () => {
    const off: ProposalSource = {
      sourceKey: 'official:stock-car',
      label: 'Stock Car (Oficial)',
      url: 'https://velocigroup.com.br/calendario',
      confidence: 'HIGH',
      fetchedAt: '',
      snapshot: {
        name: 'Etapa 12 - São Paulo',
        circuit: 'Autódromo José Carlos Pace - Interlagos',
        location: 'São Paulo',
        dateInitial: '2026-12-13',
        dateFinal: '2026-12-13',
        sessions: [{ name: 'Corrida Principal', type: 'RACE', datetime: '2026-12-13T12:00:00' }],
      },
    };
    const gem: ProposalSource = {
      sourceKey: 'ai:velocigroup.com.br',
      label: 'IA (Gemini)',
      url: 'https://velocigroup.com.br/calendario',
      confidence: 'MEDIUM',
      fetchedAt: '',
      snapshot: {
        name: 'Etapa 12 - Interlagos',
        circuit: 'Interlagos',
        location: 'Guarulhos',
        dateInitial: '2026-12-13',
        dateFinal: '2026-12-13',
        sessions: [{ name: 'Corrida Principal', type: 'RACE', datetime: '2026-12-13T14:00:00' }],
      },
    };
    const officialVsGemini: Proposal = {
      ...proposal,
      sources: [off, gem],
      suggestedSourceKey: 'official:stock-car',
      comparison: {
        fields: [
          { field: 'location', status: 'DIFFER', values: { 'official:stock-car': 'São Paulo', 'ai:velocigroup.com.br': 'Guarulhos' } },
          { field: 'circuit', status: 'DIFFER', values: { 'official:stock-car': 'Autódromo José Carlos Pace - Interlagos', 'ai:velocigroup.com.br': 'Interlagos' } },
          { field: 'dateInitial', status: 'AGREE', values: { 'official:stock-car': '2026-12-13', 'ai:velocigroup.com.br': '2026-12-13' } },
        ],
        sessions: [
          { field: 'session:RACE#1', status: 'DIFFER', values: { 'official:stock-car': '2026-12-13T12:00:00', 'ai:velocigroup.com.br': '2026-12-13T14:00:00' } },
        ],
        divergences: ['location: oficial: São Paulo | gemini: Guarulhos'],
        fieldOrigins: { dateInitial: 'both', location: 'official:stock-car' },
      },
    };

    const rows = compareRows(officialVsGemini);
    expect(rows.find(r => r.key === 'location')?.divergence).toBe('oficial: São Paulo | gemini: Guarulhos');
    expect(rows.find(r => r.key === 'location')?.origin).toBe('Oficial');
    expect(rows.find(r => r.key === 'dateInitial')?.origin).toBe('Oficial + Gemini (Alta confiança)');
    expect(rows.find(r => r.key === 'session:RACE#1')?.divergence).toBe('oficial: 13/12 12:00 | gemini: 13/12 14:00');

    const picked = withField(defaultChoice(officialVsGemini), 'circuit', 'ai:velocigroup.com.br');
    expect(preview(officialVsGemini, picked).circuit).toBe('Interlagos');
  });
});
