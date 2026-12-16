import {
  buildRegionPaints,
  categoriesForRegion,
  circuitPinsFromData,
  decoratePolygonGeoJson,
  filterMapEvents,
  pinsToGeoJson,
  racePinsFromData,
  regionKey,
  safeHexColor,
  stripePatternId,
  upcomingRacesForRegion,
} from './map-geo.utils';
import { categoryByIdMap } from './map-geo.utils';
import { MapData } from '../models/map.model';

describe('map geo utils', () => {
  const sampleData: MapData = {
    circuits: [
      { id: 'c1', slug: 'interlagos', name: 'Interlagos', city: 'São Paulo', country: 'Brasil', countryCode: 'BR', stateCode: 'SP', latitude: -23.7, longitude: -46.7 },
      { id: 'c2', slug: 'monza', name: 'Monza', city: 'Monza', country: 'Itália', countryCode: 'IT', stateCode: null, latitude: 45.62, longitude: 9.28 },
      { id: 'c3', slug: 'sem-coords', name: 'Sem Coords', city: 'X', country: 'BR', countryCode: 'BR', stateCode: 'MG', latitude: null, longitude: null },
    ],
    events: [
      { id: 'e1', slug: 'gp-sp', name: 'GP de São Paulo', dateInitial: '2028-11-01', dateFinal: '2028-11-03', city: 'São Paulo', country: 'Brasil', countryCode: 'BR', stateCode: 'SP', latitude: -23.7, longitude: -46.7, approximate: false, categoryId: 'cat-f1', circuitId: 'c1' },
      { id: 'e2', slug: 'gp-goiania', name: 'Etapa Goiânia', dateInitial: '2020-05-01', dateFinal: '2020-05-03', city: 'Goiânia', country: 'Brasil', countryCode: 'BR', stateCode: 'GO', latitude: -16.68, longitude: -49.25, approximate: true, categoryId: 'cat-sc', circuitId: null },
    ],
    categories: [
      { id: 'cat-f1', name: 'Fórmula 1', shortName: 'FORMULA1', color: '#E10600', secondaryColor: '#15151E', eventCount: 24, regions: [{ countryCode: 'BR', stateCode: 'SP' }, { countryCode: 'IT', stateCode: null }] },
      { id: 'cat-sc', name: 'Stock Car', shortName: 'STOCK_CAR', color: '#009B3A', secondaryColor: '#FFDF00', eventCount: 12, regions: [{ countryCode: 'BR', stateCode: 'SP' }, { countryCode: 'BR', stateCode: 'GO' }] },
      { id: 'cat-indy', name: 'IndyCar', shortName: 'INDYCAR', color: '#0056D2', secondaryColor: null, eventCount: 17, regions: [{ countryCode: 'US', stateCode: 'IN' }] },
    ],
  };

  it('builds BR state keys inside Brazil and country-only keys elsewhere', () => {
    expect(regionKey('br', 'sp')).toBe('BR-SP');
    expect(regionKey('US', 'IN')).toBe('US');
    expect(regionKey('it', null)).toBe('IT');
  });

  it('filters upcoming and category-matching events accurately', () => {
    const now = new Date(2026, 11, 16, 12, 0, 0);
    expect(filterMapEvents(sampleData.events, new Set(), true, now).map(e => e.id)).toEqual(['e1']);
    expect(filterMapEvents(sampleData.events, new Set(['cat-sc']), false, now).map(e => e.id)).toEqual(['e2']);
  });

  it('drops circuits without valid coordinates and colors pins by category', () => {
    const pins = circuitPinsFromData(sampleData, new Set());
    expect(pins.map(p => p.circuit?.id)).toEqual(['c1', 'c2']);
    expect(pins[0].color).toBe('#E10600');
    expect(safeHexColor('invalid')).toBe('#2459D6');
  });

  it('preserves approximate flag on city-center race pins and builds GeoJSON', () => {
    const pins = racePinsFromData(sampleData, new Set(), false);
    expect(pins.find(p => p.event?.id === 'e2')?.approximate).toBeTrue();
    const fc = pinsToGeoJson(pins);
    expect(fc.features.length).toBe(2);
    expect(fc.features[1].properties?.['approximate']).toBe(1);
  });

  it('paints Brazilian states per UF, paints non-Brazil as whole country, and computes multi-category stripes', () => {
    const paints = buildRegionPaints(sampleData.categories, new Set());
    const sp = paints.find(p => p.countryCode === 'BR' && p.stateCode === 'SP');
    const go = paints.find(p => p.countryCode === 'BR' && p.stateCode === 'GO');
    const us = paints.find(p => p.countryCode === 'US');

    expect(sp?.colors).toEqual(['#E10600', '#009B3A']);
    expect(go?.colors).toEqual(['#009B3A']);
    expect(us?.stateCode).toBeNull();
    expect(stripePatternId(sp!.colors)).toBe('stripe-e10600-009b3a');
  });

  it('decorates polygon GeoJSON features with fillColor and stripe pattern IDs', () => {
    const paints = buildRegionPaints(sampleData.categories, new Set());
    const statesGeo = decoratePolygonGeoJson(
      {
        type: 'FeatureCollection',
        features: [
          { type: 'Feature', properties: { countryCode: 'BR', stateCode: 'SP' }, geometry: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] } },
          { type: 'Feature', properties: { countryCode: 'BR', stateCode: 'RJ' }, geometry: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] } },
        ],
      },
      paints,
      'brazil-states'
    );
    expect(statesGeo.features[0].properties?.['fillPattern']).toBe('stripe-e10600-009b3a');
    expect(statesGeo.features[1].properties?.['hasPaint']).toBe(0);
  });

  it('finds all categories active in a country or Brazilian UF', () => {
    expect(categoriesForRegion(sampleData.categories, 'BR', 'SP').map(c => c.shortName)).toEqual(['FORMULA1', 'STOCK_CAR']);
    expect(categoriesForRegion(sampleData.categories, 'BR', 'GO').map(c => c.shortName)).toEqual(['STOCK_CAR']);
    expect(categoriesForRegion(sampleData.categories, 'IT', null).map(c => c.shortName)).toEqual(['FORMULA1']);
  });

  it('handles categories with null shortName safely', () => {
    const noShort = { ...sampleData.categories[0], shortName: null };
    const paints = buildRegionPaints([noShort], new Set());
    expect(paints.length).toBe(2);
    const pins = circuitPinsFromData({ ...sampleData, categories: [noShort] }, new Set());
    expect(pins[0].categoryShort).toBeNull();
  });

  it('returns only future races for a region sorted chronologically and filtered by category', () => {
    const events = [
      ...sampleData.events,
      { id: 'e3', slug: 'sc-sp-2', name: 'Final Stock Car SP', dateInitial: '2028-12-10', dateFinal: '2028-12-12', city: 'São Paulo', country: 'Brasil', countryCode: 'BR', stateCode: 'SP', latitude: -23.7, longitude: -46.7, approximate: false, categoryId: 'cat-sc', circuitId: 'c1' },
      { id: 'e4', slug: 'sc-sp-early', name: 'Abertura SP', dateInitial: '2028-04-10', dateFinal: '2028-04-12', city: 'São Paulo', country: 'Brasil', countryCode: 'BR', stateCode: 'SP', latitude: -23.7, longitude: -46.7, approximate: false, categoryId: 'cat-sc', circuitId: 'c1' },
      { id: 'e5', slug: 'sc-sp-past', name: 'Corrida Passada SP', dateInitial: '2021-04-10', dateFinal: '2021-04-12', city: 'São Paulo', country: 'Brasil', countryCode: 'BR', stateCode: 'SP', latitude: -23.7, longitude: -46.7, approximate: false, categoryId: 'cat-sc', circuitId: 'c1' },
    ];
    const byCat = categoryByIdMap(sampleData.categories);
    const now = new Date(2026, 11, 16, 12, 0, 0);

    const spRaces = upcomingRacesForRegion(events, byCat, new Set(), 'BR', 'SP', now);
    expect(spRaces.map(r => r.event.id)).toEqual(['e4', 'e1', 'e3']);
    expect(spRaces[0].category?.id).toBe('cat-sc');

    const f1Only = upcomingRacesForRegion(events, byCat, new Set(['cat-f1']), 'BR', 'SP', now);
    expect(f1Only.map(r => r.event.id)).toEqual(['e1']);

    const goPastOnly = upcomingRacesForRegion(events, byCat, new Set(), 'BR', 'GO', now);
    expect(goPastOnly).toEqual([]);
  });
});
