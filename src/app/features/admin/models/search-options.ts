import { ImportCategory, ImportSourceKey, LockedCategoryInfo } from './import.model';

export interface SourceOption {
  key: ImportSourceKey;
  label: string;
}

export type RunNoteKind = 'usage' | 'discard' | 'lock' | 'info';

export interface RunNote {
  text: string;
  kind: RunNoteKind;
}

export const IMPORT_SOURCES: readonly SourceOption[] = [
  { key: 'sportstimes', label: 'Sportstimes' },
  { key: 'gemini', label: 'Gemini (IA)' },
];

const SOURCE_LABELS: Record<string, string> = {
  sportstimes: 'Sportstimes',
  gemini: 'Gemini (IA)',
};

const SOURCE_SHORT_LABELS: Record<string, string> = {
  sportstimes: 'Sportstimes',
  gemini: 'Gemini',
};

const DAY_MONTH_FMT = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

const FIRST_SEASON_YEAR = 2020;

export const sourceLabel = (key: string): string => SOURCE_LABELS[key.toLowerCase()] ?? key;

export function seasonYears(now = new Date()): number[] {
  const last = Math.max(FIRST_SEASON_YEAR, now.getFullYear() + 2);
  const years: number[] = [];
  for (let year = FIRST_SEASON_YEAR; year <= last; year++) {
    years.push(year);
  }
  return years;
}

export function categorySources(category: ImportCategory): string[] {
  if (category.sources) return category.sources.map(s => s.toLowerCase());
  return category.source ? [category.source.toLowerCase()] : [];
}

export function geminiAvailableAt(category: ImportCategory, now = new Date()): Date | null {
  const raw = category.ai?.availableAt;
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) || date.getTime() <= now.getTime() ? null : date;
}

export const isGeminiLocked = (category: ImportCategory, now = new Date()): boolean =>
  categorySources(category).includes('gemini') && geminiAvailableAt(category, now) !== null;

export function formatDayMonth(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : DAY_MONTH_FMT.format(date);
}

export function geminiLockNotice(lastSearchAt: string | null | undefined, availableAt: string | null | undefined): string {
  if (!availableAt) return '';
  if (lastSearchAt) {
    return `Já buscada no Gemini em ${formatDayMonth(lastSearchAt)} (libera ${formatDayMonth(availableAt)})`;
  }
  return `Gemini libera em ${formatDayMonth(availableAt)}`;
}

/**
 * True whenever at least one selected source is available for the category.
 * Categories in Gemini's 30-day cooldown remain selectable so the user can confirm an extra search.
 */
export function isCategorySelectable(category: ImportCategory, selectedSources: ReadonlySet<string>): boolean {
  const sources = categorySources(category);
  return sources.some(source => selectedSources.has(source));
}

export function unavailabilityReason(category: ImportCategory, selectedSources: ReadonlySet<string>): string | null {
  if (isCategorySelectable(category, selectedSources)) return null;
  const sources = categorySources(category);
  if (sources.length === 0) return 'Nenhuma fonte disponível para esta categoria';
  if (selectedSources.size === 0) return 'Selecione ao menos uma fonte acima';
  if (selectedSources.size === 1) {
    const only = [...selectedSources][0].toLowerCase();
    const label = SOURCE_SHORT_LABELS[only] ?? only;
    return `${label} indisponível para esta categoria`;
  }
  return 'Fontes marcadas indisponíveis para esta categoria';
}

export function lockedSelections(
  categories: readonly ImportCategory[],
  chosen: ReadonlySet<string>,
  selectedSources: ReadonlySet<string>,
  now = new Date(),
): LockedCategoryInfo[] {
  if (!selectedSources.has('gemini')) return [];
  return categories
    .filter(c => chosen.has(c.category) && isGeminiLocked(c, now))
    .map(c => ({
      category: c.category,
      lastSearchAt: c.ai?.lastSearchAt ?? null,
      availableAt: c.ai?.availableAt ?? null,
    }));
}

export function extractLockedCategories(body: unknown): LockedCategoryInfo[] {
  if (!body) return [];
  if (Array.isArray(body)) return body.filter(isLockedItem);
  if (typeof body !== 'object') return [];
  const obj = body as Record<string, unknown>;
  for (const key of ['locked', 'categories', 'items']) {
    if (Array.isArray(obj[key])) {
      return (obj[key] as unknown[]).filter(isLockedItem);
    }
  }
  return isLockedItem(obj) ? [obj] : [];
}

function isLockedItem(value: unknown): value is LockedCategoryInfo {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item['category'] === 'string' && ('availableAt' in item || 'lastSearchAt' in item);
}

export function extraSearchPrompt(count: number): string {
  return count === 1
    ? '1 categoria já foi buscada este mês. Fazer busca extra?'
    : `${count} categorias já foram buscadas este mês. Fazer busca extra?`;
}

export function parseRunNotes(notes: string | null | undefined): RunNote[] {
  if (!notes) return [];
  return notes
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(text => ({ text, kind: classifyNote(text) }));
}

function classifyNote(text: string): RunNoteKind {
  const lower = text.toLowerCase();
  if (lower.includes('bloqueada') || lower.includes('teto de gasto') || lower.includes('trava')) return 'lock';
  if (lower.includes('descartad') || lower.includes('sem dados') || lower.includes('nenhuma url') || lower.includes('indisponível')) {
    return 'discard';
  }
  if (lower.includes('tokens') || lower.includes('us$')) return 'usage';
  return 'info';
}
