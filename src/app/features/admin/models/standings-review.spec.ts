import { standingProposal } from '../testing/standing-proposal';
import { decisionError, diffLines, groupStandings, hasTeams, runSummary, unchangedCount } from './standings-review';

describe('standings review', () => {
  it('lists the changes from the top of the new table, removed rows last', () => {
    const lines = diffLines(standingProposal().changes);
    expect(lines.map(l => l.name)).toEqual(['Lando Norris', 'Max Verstappen', 'Gabriel Bortoleto', 'Logan Sargeant']);
    expect(lines[0]).toEqual({ type: 'CHANGED', name: 'Lando Norris', position: '2 → 1', team: 'McLaren', points: '390 → 415' });
    expect(lines[2]).toEqual({ type: 'ADDED', name: 'Gabriel Bortoleto', position: '4', team: 'Sauber', points: '19' });
    expect(lines[3]).toEqual({ type: 'REMOVED', name: 'Logan Sargeant', position: '4', team: 'Williams', points: '0' });
  });

  it('shows a dash for a missing value', () => {
    const [line] = diffLines([{ type: 'CHANGED', name: 'Ducati', positionBefore: 1, positionAfter: 1, pointsBefore: null, pointsAfter: 50, teamBefore: null, teamAfter: null }]);
    expect(line.points).toBe('— → 50');
    expect(line.team).toBe('—');
  });

  it('counts the rows that stay the same', () => {
    expect(unchangedCount(standingProposal())).toBe(1);
  });

  it('shows the team column only when a row has a team', () => {
    expect(hasTeams(standingProposal())).toBeTrue();
    expect(hasTeams(standingProposal({ kind: 'TEAMS', changes: [{ type: 'ADDED', name: 'McLaren', positionBefore: null, positionAfter: 1, pointsBefore: null, pointsAfter: 800, teamBefore: null, teamAfter: null }] }))).toBeFalse();
  });

  it('groups proposals by category, named in order', () => {
    const groups = groupStandings([
      standingProposal({ id: 'a', category: 'STOCK_CAR', categoryName: 'Stock Car' }),
      standingProposal({ id: 'b' }),
      standingProposal({ id: 'c', category: 'STOCK_CAR', categoryName: 'Stock Car', kind: 'TEAMS' }),
    ]);
    expect(groups.map(g => [g.label, g.proposals.map(p => p.id)])).toEqual([['Fórmula 1', ['b']], ['Stock Car', ['a', 'c']]]);
  });

  it('sums up a search in words', () => {
    expect(runSummary({ proposalsCreated: 2, unchanged: 1, alreadyPending: 0, alreadyRejected: 0, warnings: [] }))
      .toBe('2 propostas novas, 1 tabela sem mudança.');
    expect(runSummary({ proposalsCreated: 0, unchanged: 0, alreadyPending: 0, alreadyRejected: 0, warnings: [] }))
      .toBe('Nenhuma tabela lida.');
  });

  it('explains a conflict and what to do next', () => {
    expect(decisionError(409)).toContain('mudou depois desta proposta');
    expect(decisionError(409)).toContain('Buscar agora');
  });
});
