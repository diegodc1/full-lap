import { SessionRes } from '../models/session.model';
import { firstSessionTime, scheduleDaysOf } from './schedule.utils';

const session = (name: string, datetime: string | null): SessionRes => ({
  id: name, name, description: '', datetime: datetime as string, transmissions: [], sessionType: 'PRACTICE',
  categoryName: 'Fórmula 1', eventId: 'e1',
});

describe('schedule utils', () => {
  it('groups the sessions by day in time order', () => {
    const days = scheduleDaysOf([
      session('Corrida', '2027-12-12T10:00:00'),
      session('Treino Livre 2', '2027-12-10T10:00:00'),
      session('Treino Livre 1', '2027-12-10T06:30:00'),
    ]);
    expect(days.map(d => d.caption)).toEqual(['10/12/2027', '12/12/2027']);
    expect(days[0].heading).toBe('Sexta-feira');
    expect(days[0].sessions.map(s => s.name)).toEqual(['Treino Livre 1', 'Treino Livre 2']);
  });

  it('is empty when no session has a time yet, as with an imported calendar', () => {
    expect(scheduleDaysOf([session('Treino Livre 1', null), session('Corrida', null)])).toEqual([]);
    expect(scheduleDaysOf([])).toEqual([]);
    expect(scheduleDaysOf(undefined)).toEqual([]);
  });

  it('lists the sessions without a time last', () => {
    const days = scheduleDaysOf([session('Corrida', null), session('Classificação', '2027-12-11T11:00:00')]);
    expect(days.map(d => d.heading)).toEqual(['Sábado', 'Horário a confirmar']);
    expect(days[1].sessions.map(s => s.name)).toEqual(['Corrida']);
  });

  it('starts the countdown at the first session with a time', () => {
    expect(firstSessionTime([session('Corrida', '2027-12-12T10:00:00'), session('TL1', null),
      session('TL2', '2027-12-10T10:00:00')])).toBe('2027-12-10T10:00:00');
    expect(firstSessionTime([session('TL1', null)])).toBeNull();
  });
});
