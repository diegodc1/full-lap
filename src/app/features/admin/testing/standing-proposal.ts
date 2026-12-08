import { StandingProposal } from '../models/standings.model';

/** A pending drivers proposal: Norris passes Verstappen, Bortoleto joins, Sargeant leaves. */
export const standingProposal = (over: Partial<StandingProposal> = {}): StandingProposal => ({
  id: 'p1',
  category: 'FORMULA1',
  categoryName: 'Fórmula 1',
  seasonYear: 2026,
  kind: 'DRIVERS',
  status: 'PENDING',
  source: 'Formula 1',
  sourceUrl: 'https://www.formula1.com/en/results/2026/drivers',
  createdAt: '2026-12-08T12:00:00Z',
  decidedAt: null,
  before: [
    { position: 1, name: 'Max Verstappen', team: 'Red Bull', points: 400 },
    { position: 2, name: 'Lando Norris', team: 'McLaren', points: 390 },
    { position: 3, name: 'Charles Leclerc', team: 'Ferrari', points: 300 },
    { position: 4, name: 'Logan Sargeant', team: 'Williams', points: 0 },
  ],
  after: [
    { position: 1, name: 'Lando Norris', team: 'McLaren', points: 415 },
    { position: 2, name: 'Max Verstappen', team: 'Red Bull', points: 410 },
    { position: 3, name: 'Charles Leclerc', team: 'Ferrari', points: 300 },
    { position: 4, name: 'Gabriel Bortoleto', team: 'Sauber', points: 19 },
  ],
  changes: [
    { type: 'REMOVED', name: 'Logan Sargeant', positionBefore: 4, positionAfter: null, pointsBefore: 0, pointsAfter: null, teamBefore: 'Williams', teamAfter: null },
    { type: 'ADDED', name: 'Gabriel Bortoleto', positionBefore: null, positionAfter: 4, pointsBefore: null, pointsAfter: 19, teamBefore: null, teamAfter: 'Sauber' },
    { type: 'CHANGED', name: 'Max Verstappen', positionBefore: 1, positionAfter: 2, pointsBefore: 400, pointsAfter: 410, teamBefore: 'Red Bull', teamAfter: 'Red Bull' },
    { type: 'CHANGED', name: 'Lando Norris', positionBefore: 2, positionAfter: 1, pointsBefore: 390, pointsAfter: 415, teamBefore: 'McLaren', teamAfter: 'McLaren' },
  ],
  ...over,
});
