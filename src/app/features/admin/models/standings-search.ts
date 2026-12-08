import { ImportRunWarning } from './import.model';
import { categoryLabel, rememberCategoryLabels } from './import-labels';
import { seasonYears } from './search-options';
import { RunStandingsRequest, StandingsReader, StandingsReaderStatus, StandingsRunResult } from './standings.model';

export const READER_STATUS_LABELS: Record<StandingsReaderStatus, string> = {
  OFFICIAL: 'Fonte oficial',
  SECONDARY: 'Fonte secundária',
  NONE: 'Sem fonte',
};

export interface CategoryOption {
  category: string;
  label: string;
  status: StandingsReaderStatus;
  sourceName: string | null;
  reason: string | null;
}

export type CategoryRunState = 'waiting' | 'running' | 'done' | 'failed';

export interface CategoryRun {
  category: string;
  label: string;
  state: CategoryRunState;
  result: StandingsRunResult | null;
  error: string | null;
}

const STATUS_RANK: Record<StandingsReaderStatus, number> = { OFFICIAL: 0, SECONDARY: 1, NONE: 2 };

/** One option per category, keeping its best source, in alphabetical order. */
export function categoryOptions(readers: StandingsReader[]): CategoryOption[] {
  const byCategory = new Map<string, CategoryOption>();
  for (const reader of readers) {
    if (!reader?.category) continue;
    const option = toOption(reader);
    const known = byCategory.get(option.category);
    if (!known || STATUS_RANK[option.status] < STATUS_RANK[known.status]) byCategory.set(option.category, option);
  }
  return [...byCategory.values()].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

/** Lets the warnings tag each category with the same name the picker shows. */
export const rememberOptionLabels = (options: CategoryOption[]) =>
  rememberCategoryLabels(options.map(o => ({ key: o.category, label: o.label })));

export const isSelectable = (option: CategoryOption) => option.status !== 'NONE';

/** Readers without a status predate it, and all of them read the official site. */
export function readerStatus(reader: StandingsReader): StandingsReaderStatus {
  const status = reader.status?.toUpperCase();
  if (status === 'OFFICIAL' || status === 'SECONDARY' || status === 'NONE') return status;
  if (!reader.source) return 'NONE';
  return status ? 'SECONDARY' : 'OFFICIAL';
}

/** The seasons a table can exist for: this year back to the first one the site imports. */
export function standingsYears(now = new Date()): number[] {
  return seasonYears(now).filter(year => year <= now.getFullYear()).reverse();
}

export function runRequest(categories: string[], year: number | null): RunStandingsRequest {
  return year === null ? { categories } : { categories, year };
}

export const waitingRun = (option: CategoryOption): CategoryRun =>
  ({ category: option.category, label: option.label, state: 'waiting', result: null, error: null });

export function mergeRuns(runs: CategoryRun[]): StandingsRunResult {
  const total: StandingsRunResult = { proposalsCreated: 0, unchanged: 0, alreadyPending: 0, alreadyRejected: 0, warnings: [] };
  for (const { result, error, label } of runs) {
    if (error) total.warnings.push(`${label}: ${error}`);
    if (!result) continue;
    total.proposalsCreated += result.proposalsCreated;
    total.unchanged += result.unchanged;
    total.alreadyPending += result.alreadyPending;
    total.alreadyRejected += result.alreadyRejected;
    total.warnings.push(...(result.warnings ?? []));
  }
  return total;
}

export const runWarnings = (runs: CategoryRun[]): ImportRunWarning[] =>
  runs.flatMap(run => (run.result?.warnings ?? []).map(message => ({ category: run.category, source: '', message })));

export function runError(status: number): string {
  switch (status) {
    case 0:
      return 'Sem conexão com a API.';
    case 400:
      return 'A busca não aceitou esta categoria ou este ano.';
    default:
      return 'A leitura falhou. Tente de novo.';
  }
}

function toOption(reader: StandingsReader): CategoryOption {
  const status = readerStatus(reader);
  return {
    category: reader.category,
    label: categoryLabel(reader.category, reader.categoryName || readableKey(reader.category)),
    status,
    sourceName: status === 'NONE' ? null : reader.sourceName || reader.source,
    reason: status === 'NONE' ? reader.reason || 'Nenhuma fonte confiável publica esta tabela.' : null,
  };
}

const readableKey = (key: string) =>
  key.toLowerCase().split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
