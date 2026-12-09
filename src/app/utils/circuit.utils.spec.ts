import {
  categoryTabsOf, circuitMatches, circuitPlace, circuitTitle, curiositiesOf, lapRecordFor, lapRecordsOf, mapUrl, recentWinnersOf,
} from './circuit.utils';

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

  describe('per category', () => {
    const legacy = { lapRecordTime: '1:10.540', lapRecordDriver: 'Valtteri Bottas', lapRecordYear: 2018, lapRecordCategory: 'Fórmula 1' };
    const records = [
      { category: 'Stock Car Pro Series', categoryShort: 'SCPS', time: '1:19.000', driver: 'A', year: 2023, sourceUrl: 'http://x.com' },
      { category: 'Fórmula 1', categoryShort: 'F1', time: '1:10.540', driver: 'Valtteri Bottas', year: 2018 },
      { category: 'MotoGP', time: ' ' },
    ];

    it('reads lapRecords and drops entries without a time or with a plain http source', () => {
      const list = lapRecordsOf({ ...legacy, lapRecords: records });
      expect(list.map(r => r.category)).toEqual(['Stock Car Pro Series', 'Fórmula 1']);
      expect(list[0].sourceUrl).toBeNull();
    });

    it('falls back to the old single record when lapRecords is missing or empty', () => {
      expect(lapRecordsOf(legacy)).toEqual([jasmine.objectContaining({ category: 'Fórmula 1', time: '1:10.540', year: 2018 })]);
      expect(lapRecordsOf({ ...legacy, lapRecords: [] }).length).toBe(1);
      expect(lapRecordsOf({})).toEqual([]);
    });

    it('picks the record of the race category, else the first one', () => {
      expect(lapRecordFor({ lapRecords: records }, 'formula 1')?.driver).toBe('Valtteri Bottas');
      expect(lapRecordFor({ lapRecords: records }, 'Porsche Cup')?.category).toBe('Stock Car Pro Series');
      expect(lapRecordFor({}, 'F1')).toBeNull();
    });

    it('lists only categories with data, F1 first, without repeats', () => {
      const tabs = categoryTabsOf({
        lapRecords: records,
        recentWinners: [
          { year: 2024, category: 'MotoGP', driver: 'B' },
          { year: 2023, category: 'Formula 1', categoryShort: 'F1', driver: 'C' },
        ],
      });
      expect(tabs.map(t => t.label)).toEqual(['Fórmula 1', 'Stock Car Pro Series', 'MotoGP']);
    });

    it('names a legacy record without category', () => {
      expect(categoryTabsOf({ lapRecordTime: '1:00.000' })).toEqual([{ key: '', label: 'Geral' }]);
      expect(categoryTabsOf({})).toEqual([]);
    });
  });

  it('finds circuits by name, full name, city or country without accents or case', () => {
    const c = { name: 'Interlagos', description: 'Autódromo José Carlos Pace', city: 'São Paulo', country: 'Brasil' };
    expect(['interlagos', 'JOSE carlos', 'sao paulo', 'brasil', '', '  ']
      .every(q => circuitMatches(c, q))).toBeTrue();
    expect(circuitMatches(c, 'monza')).toBeFalse();
    expect(circuitMatches({ ...c, city: null }, 'paulo')).toBeFalse();
  });
});
