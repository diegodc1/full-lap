import { circuitPlace, circuitTitle, curiositiesOf, mapUrl, recentWinnersOf } from './circuit.utils';

describe('circuit utils', () => {
  it('names the circuit by its full name, else by its short name', () => {
    expect(circuitTitle({ name: 'Interlagos', description: 'Autódromo José Carlos Pace' })).toBe('Autódromo José Carlos Pace');
    expect(circuitTitle({ name: 'Interlagos', description: null as unknown as string })).toBe('Interlagos');
    expect(circuitTitle({ name: 'Interlagos', description: '  ' })).toBe('Interlagos');
  });

  it('joins city and country, skipping the missing one', () => {
    expect(circuitPlace({ city: 'São Paulo', country: 'Brasil' })).toBe('São Paulo, Brasil');
    expect(circuitPlace({ city: null, country: 'Brasil' })).toBe('Brasil');
    expect(circuitPlace({ city: ' ', country: null as unknown as string })).toBe('');
  });

  it('links to OpenStreetMap only with valid coordinates', () => {
    expect(mapUrl({ latitude: -23.7036, longitude: -46.6997 }))
      .toBe('https://www.openstreetmap.org/?mlat=-23.7036&mlon=-46.6997#map=14/-23.7036/-46.6997');
    expect(mapUrl({ latitude: 0, longitude: 0 })).toContain('mlat=0&mlon=0');
    expect(mapUrl({ latitude: null, longitude: -46.6 })).toBeNull();
    expect(mapUrl({ latitude: 91, longitude: 10 })).toBeNull();
    expect(mapUrl({ latitude: 10, longitude: -181 })).toBeNull();
    expect(mapUrl({ latitude: NaN, longitude: 10 })).toBeNull();
    expect(mapUrl({ latitude: '10' as unknown as number, longitude: 10 })).toBeNull();
  });

  it('keeps only curiosities with text and an https source', () => {
    expect(curiositiesOf({
      curiosities: [
        { text: ' Fato ', sourceUrl: 'https://www.wikipedia.org/x' },
        { text: 'Sem https', sourceUrl: 'http://example.com' },
        { text: ' ', sourceUrl: 'https://example.com' },
      ],
    })).toEqual([{ text: 'Fato', sourceUrl: 'https://www.wikipedia.org/x', sourceHost: 'wikipedia.org' }]);
    expect(curiositiesOf({})).toEqual([]);
  });

  it('orders the winners from the newest year and drops incomplete rows', () => {
    const winners = recentWinnersOf({
      recentWinners: [
        { year: 2022, category: 'MotoGP', driver: 'A' },
        { year: 2024, category: 'Fórmula 1', driver: 'B' },
        { year: 2024, category: 'Fórmula 1', driver: ' ' },
      ],
    });
    expect(winners.map(w => w.year)).toEqual([2024, 2022]);
    expect(recentWinnersOf({ recentWinners: null })).toEqual([]);
  });
});
