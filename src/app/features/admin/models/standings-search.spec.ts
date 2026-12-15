import { CategoryRun, categoryOptions, mergeRuns, readerStatus, runRequest, runWarnings, standingsYears } from './standings-search';
import { StandingsReader } from './standings.model';

const reader = (over: Partial<StandingsReader> = {}): StandingsReader =>
  ({ category: 'FORMULA1', source: 'f1', kinds: ['DRIVERS'], url: null, sourceName: 'Formula 1', sourceUrl: null, ...over });

describe('standings-search', () => {
  it('treats a reader without status as the official site, and one without source as none', () => {
    expect(readerStatus(reader())).toBe('OFFICIAL');
    expect(readerStatus(reader({ status: 'secondary' as never }))).toBe('SECONDARY');
    expect(readerStatus(reader({ source: null }))).toBe('NONE');
    expect(readerStatus(reader({ status: 'OTHER' as never }))).toBe('SECONDARY');
  });

  it('keeps one option per category, with its best source, sorted by name', () => {
    const options = categoryOptions([
      reader({ category: 'STOCK_CAR', status: 'SECONDARY', sourceName: 'Wikipedia' }),
      reader({ category: 'STOCK_CAR', status: 'OFFICIAL', sourceName: 'Vicar' }),
      reader({ category: 'FORMULA_MERCOSUL', categoryName: 'Fórmula Mercosul', status: 'NONE', source: null }),
    ]);
    expect(options.map(o => [o.category, o.status, o.sourceName])).toEqual([
      ['FORMULA_MERCOSUL', 'NONE', null],
      ['STOCK_CAR', 'OFFICIAL', 'Vicar'],
    ]);
    expect(options[0].reason).toContain('Nenhuma fonte');
    expect(categoryOptions([reader({ category: 'TURISMO_NACIONAL' })])[0].label).toBe('Turismo Nacional');
  });

  it('names WEC from the shared category labels, not from its key', () => {
    expect(categoryOptions([reader({ category: 'WEC' })])[0].label).toBe('WEC');
  });

  it('lists the seasons from this year back', () => {
    const years = standingsYears(new Date(2026, 11, 8));
    expect(years[0]).toBe(2026);
    expect(years.at(-1)).toBe(2020);
  });

  it('sends the year only when one is picked', () => {
    expect(runRequest(['WEC'], null)).toEqual({ categories: ['WEC'] });
    expect(runRequest(['WEC'], 2025)).toEqual({ categories: ['WEC'], year: 2025 });
  });

  it('adds up the runs and tags each warning with its category', () => {
    const runs: CategoryRun[] = [
      { category: 'WEC', label: 'WEC', state: 'done', error: null,
        result: { proposalsCreated: 2, unchanged: 1, alreadyPending: 1, alreadyRejected: 0, warnings: ['WEC 2026: tabela vazia'] } },
      { category: 'F1', label: 'Fórmula 1', state: 'failed', error: 'Sem conexão com a API.', result: null },
    ];
    expect(mergeRuns(runs)).toEqual({
      proposalsCreated: 2, unchanged: 1, alreadyPending: 1, alreadyRejected: 0,
      warnings: ['WEC 2026: tabela vazia', 'Fórmula 1: Sem conexão com a API.'],
    });
    expect(runWarnings(runs)).toEqual([{ category: 'WEC', source: '', message: 'WEC 2026: tabela vazia' }]);
  });
});
