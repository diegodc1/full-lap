import { ImportCategory, ImportSourceKey } from './import.model';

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

const DATE_FMT = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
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
  geminiAvailableAt(category, now) !== null;

export function formatUnlockDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : DATE_FMT.format(date);
}

/**
 * True when the category has at least one source selected by the user that is not
 * blocked by the 30-day Gemini cooldown.
 */
export function isCategorySelectable(
  category: ImportCategory,
  selectedSources: ReadonlySet<string>,
  now = new Date(),
): boolean {
  const sources = categorySources(category);
  const locked = isGeminiLocked(category, now);
  return sources.some(source => selectedSources.has(source) && (source !== 'gemini' || !locked));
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
