import {
  categoryKey, categoryTabsOf, circuitMatches, circuitPlace, circuitTitle, curiositiesOf, googleMapsUrl, hasValidCoordinates, lapRecordsOf, mapUrl, recentWinnersOf, resultsForCategory,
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

  it('validates coordinates and builds Google Maps links cleanly', () => {
    expect(hasValidCoordinates(-23.7036, -46.6997)).toBeTrue();
    expect(hasValidCoordinates(null, -46.6997)).toBeFalse();
    expect(googleMapsUrl({ latitude: -23.7036, longitude: -46.6997 }))
      .toBe('https://www.google.com/maps/search/?api=1&query=-23.7036,-46.6997');
    expect(googleMapsUrl({ latitude: 95, longitude: 0 })).toBeNull();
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

    it('picks the record and the winners of the race category, by name or short key', () => {
      const circuit = { lapRecords: records, recentWinners: [
        { year: 2024, category: 'Fórmula 1', driver: 'Max' },
        { year: 2024, category: 'Stock Car', driver: 'Gabriel' },
      ] };
      const f1 = resultsForCategory(circuit, { name: 'Fórmula 1', categoryShort: 'FORMULA1' });
      expect(f1?.record?.driver).toBe('Valtteri Bottas');
      expect(f1?.winners.map(w => w.driver)).toEqual(['Max']);
      expect(resultsForCategory(circuit, { name: 'Outro nome', categoryShort: 'SCPS' })?.record?.category).toBe('Stock Car Pro Series');
    });

    it('gives nothing for a category the circuit has no data for, or with no category', () => {
      expect(resultsForCategory({ lapRecords: records }, { name: 'Porsche Cup' })).toBeNull();
      expect(resultsForCategory({ lapRecordTime: '1:00.000' }, { name: ' ', categoryShort: null })).toBeNull();
      expect(resultsForCategory({ lapRecords: records }, undefined)).toBeNull();
      expect(resultsForCategory({}, { name: 'Fórmula 1' })).toBeNull();
    });

    it('gives the same key to common spellings of a category', () => {
      const same = (names: string[]) => new Set(names.map(categoryKey)).size === 1;
      expect(same(['F1', 'Fórmula 1', 'Formula One', 'FORMULA1', 'formula-1'])).toBeTrue();
      expect(same(['MotoGP', 'Moto GP', 'MOTOGP'])).toBeTrue();
      expect(same(['IndyCar', 'Indy', 'Indy Car', 'NTT IndyCar Series'])).toBeTrue();
      expect(same(['Stock Car', 'STOCK_CAR', 'Stock Car Pro Series', 'SCPS'])).toBeTrue();
      expect(categoryKey('Porsche Cup')).not.toBe(categoryKey('Stock Car'));
    });

    it('joins F1 and Fórmula 1 into one tab named with the fullest name', () => {
      const circuit = {
        lapRecords: [{ category: 'F1', time: '1:10.540' }],
        recentWinners: [
          { year: 2024, category: 'Fórmula 1', driver: 'Max' },
          { year: 2023, category: 'F1', driver: 'Lewis' },
          { year: 2024, category: 'Porsche Cup', categoryShort: 'PORSCHE_CUP', driver: 'D' },
          { year: 2023, category: 'Porsche Carrera Cup', categoryShort: 'PORSCHE_CUP', driver: 'E' },
        ],
      };
      expect(categoryTabsOf(circuit).map(t => t.label)).toEqual(['Fórmula 1', 'Porsche Carrera Cup']);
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
      expect(categoryTabsOf({ lapRecordTime: '1:00.000' })).toEqual([{ key: '', label: 'Geral', aliases: [''] }]);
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
