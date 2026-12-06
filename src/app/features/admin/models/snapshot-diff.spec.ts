import { EventSnapshot } from './import.model';
import { diffRows, sessionTime } from './snapshot-diff';

const event = (sessions: EventSnapshot['sessions']): EventSnapshot => ({
  name: 'GP de Abu Dhabi',
  location: 'Yas Marina',
  dateInitial: '2026-12-04',
  dateFinal: '2026-12-06',
  sessions,
});

describe('diffRows', () => {
  it('marks only the session whose time changed', () => {
    const before = event([
      { name: 'Treino Livre 1', type: 'PRACTICE', datetime: '2026-12-04T06:30:00' },
      { name: 'Corrida', type: 'RACE', datetime: '2026-12-06T10:00:00' },
    ]);
    const after = event([
      { name: 'Practice 1', type: 'PRACTICE', datetime: '2026-12-04T06:30:00' },
      { name: 'Race', type: 'RACE', datetime: '2026-12-06T11:00:00' },
    ]);
    const changed = diffRows(before, after).filter(r => r.changed);
    expect(changed).toEqual([{ label: 'Corrida', before: '06/12 10:00', after: '06/12 11:00', changed: true, session: true }]);
  });

  it('shows a new event with an empty before', () => {
    const rows = diffRows(null, event([{ name: 'Race', type: 'RACE', datetime: '2026-12-06T10:00:00' }]));
    expect(rows.map(r => r.before)).toEqual(['', '', '', '']);
    expect(rows[2].after).toBe('04/12 a 06/12/2026');
  });

  it('treats a missing location as empty, not as a change', () => {
    const after = { ...event([]), location: null };
    expect(diffRows(null, after)[1].changed).toBeFalse();
  });

  it('formats session time without changing the time zone', () => {
    expect(sessionTime('2026-12-06T23:30:00')).toBe('06/12 23:30');
  });

  it('includes circuit when present on either snapshot', () => {
    const before = { ...event([]), circuit: 'Interlagos' };
    const after = { ...event([]), circuit: 'Autódromo José Carlos Pace' };
    const row = diffRows(before, after).find(r => r.label === 'Circuito');
    expect(row).toEqual({
      label: 'Circuito',
      before: 'Interlagos',
      after: 'Autódromo José Carlos Pace',
      changed: true,
      session: false,
    });
  });
});
