import { SessionRes } from '../models/session.model';
import { Transmission } from '../models/transmission.model';
import { channelLinks, sessionLinks, watchLink } from './watch.utils';

const channel = (name: string, extra: Partial<Transmission> = {}): Transmission =>
  ({ name, platformType: 'INTERNET', url: `https://${name.toLowerCase()}.com`, color: '#000000', ...extra });

const session = (id: string, transmissions: Transmission[], datetime = '2027-03-14T15:00:00'): SessionRes =>
  ({ id, name: id, description: '', datetime, transmissions, sessionType: 'RACE', categoryName: 'F1', eventId: 'e1' });

describe('watch utils', () => {
  it('uses the exact link of the live when there is one', () => {
    const link = watchLink(channel('F1TV', { sessionUrl: 'https://www.youtube.com/watch?v=abc' }));
    expect(link.href).toBe('https://www.youtube.com/watch?v=abc');
  });

  it('falls back to the channel address without a session link', () => {
    const link = watchLink(channel('Band', { sessionUrl: null }));
    expect(link.href).toBe('https://band.com/');
  });

  it('never links a non web address', () => {
    const link = watchLink(channel('Band', { sessionUrl: 'javascript:alert(1)', url: 'javascript:alert(2)' }));
    expect(link.href).toBe('');
  });

  it('lists each channel of the event once, linking to the channel', () => {
    const links = channelLinks([
      session('Treino', [channel('Band', { sessionUrl: 'https://youtu.be/a' })]),
      session('Corrida', [channel('Band'), channel('F1TV')]),
    ]);
    expect(links.map(l => l.name)).toEqual(['Band', 'F1TV']);
    expect(links[0].href).toBe('https://band.com/');
  });

  it('lists the channels of one session with the exact live link', () => {
    const links = sessionLinks([channel('Band'), channel('F1TV', { sessionUrl: 'https://youtu.be/a' })]);
    expect(links.map(l => l.href)).toEqual(['https://band.com/', 'https://youtu.be/a']);
  });

  it('skips the no broadcast placeholder', () => {
    expect(channelLinks([session('Corrida', [channel('Sem transmissão')])])).toEqual([]);
    expect(sessionLinks([channel('Sem transmissão')])).toEqual([]);
    expect(channelLinks(undefined)).toEqual([]);
    expect(sessionLinks(undefined)).toEqual([]);
  });
});
