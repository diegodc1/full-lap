import { EventSnapshot, Proposal, SessionSnapshot } from '../models/import.model';

const session = (name: string, type: string, datetime: string): SessionSnapshot => ({ name, type, datetime });

const snapshot = (dateInitial: string, location: string | null, sessions: SessionSnapshot[]): EventSnapshot => ({
  name: 'GP de Teste',
  location,
  dateInitial,
  dateFinal: '2026-04-12',
  sessions,
});

/** A NEW proposal with two sources that differ in a date, the place and two sessions of the same type. */
export function twoSourceProposal(): Proposal {
  const a = snapshot('2026-04-10', 'Interlagos', [
    session('Treino Livre 1', 'PRACTICE', '2026-04-10T10:00:00'),
    session('Treino Livre 2', 'PRACTICE', '2026-04-10T14:00:00'),
    session('Corrida', 'RACE', '2026-04-12T13:00:00'),
  ]);
  const b = snapshot('2026-04-11', null, [
    session('Treino Livre 1', 'PRACTICE', '2026-04-11T09:00:00'),
    session('Treino Livre 2', 'PRACTICE', '2026-04-11T12:00:00'),
    session('Corrida', 'RACE', '2026-04-12T14:00:00'),
  ]);
  const values = (x: string | null, y: string | null) => ({ a: x, b: y });
  return {
    id: 'p1',
    category: 'STOCK_CAR',
    seasonYear: 2026,
    action: 'NEW',
    status: 'PENDING',
    eventId: null,
    before: null,
    after: null,
    createdAt: '',
    decidedAt: null,
    suggestedSourceKey: 'a',
    sources: [
      { sourceKey: 'a', label: 'Fonte A', url: 'https://a.example', confidence: 'HIGH', fetchedAt: '', snapshot: a },
      { sourceKey: 'b', label: 'Fonte B', url: null, confidence: 'LOW', fetchedAt: '', snapshot: b },
    ],
    comparison: {
      fields: [
        { field: 'dateInitial', status: 'DIFFER', values: values('2026-04-10', '2026-04-11') },
        { field: 'dateFinal', status: 'AGREE', values: values('2026-04-12', '2026-04-12') },
        { field: 'location', status: 'MISSING', values: values('Interlagos', null) },
      ],
      sessions: [
        { field: 'session:PRACTICE#1', status: 'DIFFER', values: values('2026-04-10T10:00:00', '2026-04-11T09:00:00') },
        { field: 'session:PRACTICE#2', status: 'DIFFER', values: values('2026-04-10T14:00:00', '2026-04-11T12:00:00') },
        { field: 'session:RACE#1', status: 'DIFFER', values: values('2026-04-12T13:00:00', '2026-04-12T14:00:00') },
      ],
    },
  };
}
