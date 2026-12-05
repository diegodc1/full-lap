import { DiffRow } from './snapshot-diff';
import { changeLines, unchangedCount } from './change-lines';

const r = (label: string, before: string, after: string, session = true): DiffRow =>
  ({ label, before, after, changed: before !== after, session });

describe('changeLines', () => {
  const rows = [
    r('Nome', 'GP', 'GP', false),
    r('Local', 'Interlagos', 'Interlagos', false),
    r('Treino Livre 1', '10/04 10:00', '10/04 11:00'),
    r('Corrida', '', '12/04 13:00'),
    r('Classificação', '11/04 15:00', ''),
  ];

  it('shows only what changes in a change, with how it changes', () => {
    expect(changeLines(rows, 'CHANGED').map(l => [l.label, l.state])).toEqual([
      ['Treino Livre 1', 'changed'],
      ['Corrida', 'added'],
      ['Classificação', 'removed'],
    ]);
    expect(unchangedCount(rows)).toBe(1);
  });

  it('shows everything but the name when asked for all', () => {
    expect(changeLines(rows, 'CHANGED', true).map(l => l.label)).toEqual(['Local', 'Treino Livre 1', 'Corrida', 'Classificação']);
  });

  it('shows the sessions of a new event, or all of it in a preview, and a removed one struck through', () => {
    expect(changeLines(rows, 'NEW').map(l => l.label)).toEqual(['Treino Livre 1', 'Corrida', 'Classificação']);
    expect(changeLines(rows, 'NEW', true).every(l => l.state === 'same')).toBeTrue();
    expect(changeLines(rows, 'REMOVED').every(l => l.state === 'removed')).toBeTrue();
  });
});
