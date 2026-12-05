import { ImportCategory } from './import.model';
import {
  categorySources,
  extractLockedCategories,
  extraSearchPrompt,
  formatDayMonth,
  geminiLockNotice,
  isCategorySelectable,
  isGeminiLocked,
  lockedSelections,
  parseRunNotes,
  seasonYears,
  sourceLabel,
  unavailabilityReason,
} from './search-options';

const NOW = new Date('2026-12-05T18:00:00Z');

const cat = (overrides: Partial<ImportCategory> = {}): ImportCategory => ({
  category: 'FORMULA1',
  name: 'Formula 1',
  source: 'sportstimes',
  sources: ['sportstimes'],
  searchable: true,
  ai: { enabled: false, referenceUrls: [], lastSearchAt: null, availableAt: null },
  ...overrides,
});

describe('search-options', () => {
  it('lists season years from 2020 through current year + 2', () => {
    expect(seasonYears(NOW)).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028]);
  });

  it('falls back to legacy single source when sources array is absent', () => {
    expect(categorySources({ category: 'FORMULA1', name: 'Formula 1', source: 'sportstimes' })).toEqual(['sportstimes']);
    expect(sourceLabel('gemini')).toBe('Gemini (IA)');
  });

  it('detects 30-day Gemini lock only when category supports gemini and availableAt is in the future', () => {
    const locked = cat({
      category: 'STOCK_CAR',
      sources: ['gemini'],
      ai: { enabled: true, referenceUrls: [], lastSearchAt: '2026-12-01T15:00:00Z', availableAt: '2026-12-31T15:00:00Z' },
    });
    const unlocked = cat({
      category: 'STOCK_CAR',
      sources: ['gemini'],
      ai: { enabled: true, referenceUrls: [], lastSearchAt: '2026-10-01T15:00:00Z', availableAt: '2026-10-31T15:00:00Z' },
    });

    expect(isGeminiLocked(locked, NOW)).toBeTrue();
    expect(isGeminiLocked(unlocked, NOW)).toBeFalse();
    expect(formatDayMonth('2026-12-31T15:00:00Z')).toBe('31/12');
    expect(geminiLockNotice('2026-12-01T15:00:00Z', '2026-12-31T15:00:00Z')).toBe(
      'Já buscada no Gemini em 01/12 (libera 31/12)',
    );
  });

  it('keeps locked Gemini categories selectable and disables only when no checked source is available', () => {
    const geminiOnlyLocked = cat({
      category: 'STOCK_CAR',
      sources: ['gemini'],
      ai: { enabled: true, referenceUrls: [], lastSearchAt: '2026-12-01T15:00:00Z', availableAt: '2026-12-31T15:00:00Z' },
    });
    const sportstimesOnly = cat({ category: 'FORMULA_INDY', sources: ['sportstimes'] });
    const noSources = cat({ category: 'COPA_HB20', source: null, sources: [] });

    expect(isCategorySelectable(geminiOnlyLocked, new Set(['gemini']))).toBeTrue();
    expect(isCategorySelectable(sportstimesOnly, new Set(['sportstimes', 'gemini']))).toBeTrue();
    expect(isCategorySelectable(sportstimesOnly, new Set(['gemini']))).toBeFalse();
    expect(unavailabilityReason(sportstimesOnly, new Set(['gemini']))).toBe('Gemini indisponível para esta categoria');
    expect(unavailabilityReason(noSources, new Set(['gemini']))).toBe('Nenhuma fonte disponível para esta categoria');
  });

  it('finds locked selected categories only when gemini is selected', () => {
    const stockCar = cat({
      category: 'STOCK_CAR',
      sources: ['gemini'],
      ai: { enabled: true, referenceUrls: [], lastSearchAt: '2026-12-01T15:00:00Z', availableAt: '2026-12-31T15:00:00Z' },
    });
    const f1 = cat({
      category: 'FORMULA1',
      sources: ['sportstimes', 'gemini'],
      ai: { enabled: true, referenceUrls: [], lastSearchAt: '2026-12-02T15:00:00Z', availableAt: '2027-01-01T15:00:00Z' },
    });

    expect(lockedSelections([stockCar, f1], new Set(['STOCK_CAR', 'FORMULA1']), new Set(['sportstimes']), NOW)).toEqual([]);
    expect(lockedSelections([stockCar, f1], new Set(['STOCK_CAR', 'FORMULA1']), new Set(['gemini']), NOW).length).toBe(2);
    expect(extraSearchPrompt(1)).toBe('1 categoria já foi buscada este mês. Fazer busca extra?');
    expect(extraSearchPrompt(2)).toBe('2 categorias já foram buscadas este mês. Fazer busca extra?');
  });

  it('extracts locked categories from 409 payloads and ignores plain conflict errors', () => {
    expect(extractLockedCategories([{ category: 'STOCK_CAR', lastSearchAt: '2026-12-01T15:00:00Z', availableAt: '2026-12-31T15:00:00Z' }]).length).toBe(1);
    expect(extractLockedCategories({ locked: [{ category: 'STOCK_CAR', lastSearchAt: null, availableAt: '2026-12-31T15:00:00Z' }] }).length).toBe(1);
    expect(extractLockedCategories({ message: 'An import is already running' })).toEqual([]);
  });

  it('parses and classifies run notes for tokens/cost, discards and locks', () => {
    const notes = parseRunNotes([
      'STOCK_CAR (2026): 12 eventos válidos em 1 fontes (1226 in / 3294 out tokens, US$ 0.0000)',
      'STOCK_CAR (2026): 2 eventos descartados na validação',
      'FORMULA1: busca por IA bloqueada até 2026-12-31T12:00:00Z',
    ].join('\n'));

    expect(notes.map(n => n.kind)).toEqual(['usage', 'discard', 'lock']);
  });
});
