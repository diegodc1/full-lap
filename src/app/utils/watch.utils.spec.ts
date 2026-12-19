import { SessionRes } from '../models/session.model';
import { Transmission } from '../models/transmission.model';
import { watchGroups, watchLink } from './watch.utils';

const channel = (name: string, extra: Partial<Transmission> = {}): Transmission =>
  ({ name, platformType: 'INTERNET', url: `https://${name.toLowerCase()}.com`, color: '#000000', ...extra });

const session = (id: string, transmissions: Transmission[], datetime = '2027-03-14T15:00:00'): SessionRes =>
  ({ id, name: id, description: '', datetime, transmissions, sessionType: 'RACE', categoryName: 'F1', eventId: 'e1' });

describe('watch utils', () => {
  it('uses the exact link of the live when there is one', () => {
    const link = watchLink(channel('F1TV', { sessionUrl: 'https://www.youtube.com/watch?v=abc' }));
    expect(link.href).toBe('https://www.youtube.com/watch?v=abc');
    expect(link.live).toBeTrue();
  });

  it('falls back to the channel address without a session link', () => {
    const link = watchLink(channel('Band', { sessionUrl: null }));
    expect(link.href).toBe('https://band.com/');
    expect(link.live).toBeFalse();
  });

  it('never links a non web address', () => {
    const link = watchLink(channel('Band', { sessionUrl: 'javascript:alert(1)', url: 'javascript:alert(2)' }));
    expect(link.href).toBe('');
    expect(link.live).toBeFalse();
  });

  it('shows one list when every session has the same channels and links', () => {
    const groups = watchGroups([session('Treino', [channel('Band')]), session('Corrida', [channel('Band')])]);
    expect(groups.length).toBe(1);
    expect(groups[0].label).toBeNull();
    expect(groups[0].links.map(l => l.name)).toEqual(['Band']);
  });

  it('shows one group per session when the channels differ', () => {
    const groups = watchGroups([session('Treino', [channel('Band')]), session('Corrida', [channel('Band'), channel('F1TV')])]);
    expect(groups.map(g => g.label)).toEqual(['Treino · 15:00', 'Corrida · 15:00']);
    expect(groups[1].links.map(l => l.name)).toEqual(['Band', 'F1TV']);
  });

  it('shows one group per session when only the live link differs', () => {
    const groups = watchGroups([
      session('Treino', [channel('F1TV', { sessionUrl: 'https://youtu.be/a' })]),
      session('Corrida', [channel('F1TV', { sessionUrl: 'https://youtu.be/b' })]),
    ]);
    expect(groups.length).toBe(2);
    expect(groups.map(g => g.links[0].href)).toEqual(['https://youtu.be/a', 'https://youtu.be/b']);
  });

  it('skips the no broadcast placeholder and sessions without channels', () => {
    expect(watchGroups([session('Corrida', [channel('Sem transmissão')])])).toEqual([]);
    expect(watchGroups(undefined)).toEqual([]);
  });

  it('leaves the time out of the label when the session has none', () => {
    const groups = watchGroups([session('Treino', [channel('Band')], ''), session('Corrida', [channel('F1TV')])]);
    expect(groups[0].label).toBe('Treino');
  });
});
