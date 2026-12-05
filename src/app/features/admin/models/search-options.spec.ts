import { ImportCategory } from './import.model';
import {
  categorySources,
  formatUnlockDate,
  isCategorySelectable,
  isGeminiLocked,
  parseRunNotes,
  seasonYears,
  sourceLabel,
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

  it('detects 30-day Gemini lock only while availableAt is in the future', () => {
    const locked = cat({
      category: 'STOCK_CAR',
      sources: ['gemini'],
      ai: { enabled: true, referenceUrls: [], lastSearchAt: '2026-12-01T12:00:00Z', availableAt: '2026-12-31T12:00:00Z' },
    });
    const unlocked = cat({
      category: 'STOCK_CAR',
      sources: ['gemini'],
      ai: { enabled: true, referenceUrls: [], lastSearchAt: '2026-10-01T12:00:00Z', availableAt: '2026-10-31T12:00:00Z' },
    });

    expect(isGeminiLocked(locked, NOW)).toBeTrue();
    expect(isGeminiLocked(unlocked, NOW)).toBeFalse();
    expect(formatUnlockDate('2026-12-31T12:00:00Z')).toMatch(/\d{2}\/\d{2}\/2026/);
  });

  it('disables a category when its only eligible source is locked Gemini', () => {
    const bothLocked = cat({
      sources: ['sportstimes', 'gemini'],
      ai: { enabled: true, referenceUrls: [], lastSearchAt: '2026-12-01T12:00:00Z', availableAt: '2026-12-31T12:00:00Z' },
    });
    const geminiOnlyLocked = cat({
      category: 'STOCK_CAR',
      sources: ['gemini'],
      ai: { enabled: true, referenceUrls: [], lastSearchAt: '2026-12-01T12:00:00Z', availableAt: '2026-12-31T12:00:00Z' },
    });

    expect(isCategorySelectable(geminiOnlyLocked, new Set(['sportstimes', 'gemini']), NOW)).toBeFalse();
    expect(isCategorySelectable(bothLocked, new Set(['gemini']), NOW)).toBeFalse();
    expect(isCategorySelectable(bothLocked, new Set(['sportstimes', 'gemini']), NOW)).toBeTrue();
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
