export type AutomationJob = 'CALENDAR_IMPORT' | 'SESSION_TIMES' | 'STANDINGS' | 'RACE_RESULTS' | 'CIRCUIT_INFO'
  | 'CIRCUIT_PHOTOS' | 'TRANSMISSIONS';
export type AutomationStatus = 'SUCCESS' | 'ERROR' | 'NOTHING_TO_DO' | 'SKIPPED';
export type AutomationTrigger = 'SCHEDULE' | 'STARTUP' | 'MANUAL';

export interface AutomationJobInfo {
  job: AutomationJob;
  label: string;
  schedule: string;
  globallyEnabled: boolean;
  perCategory: boolean;
  running?: boolean;
  lastRun?: LastRun | null;
}

export interface AutomationRun {
  id: string;
  job: AutomationJob;
  category: string | null;
  categoryName: string | null;
  trigger: AutomationTrigger;
  status: AutomationStatus;
  startedAt: string;
  finishedAt: string | null;
  summary: string;
  errorDetail: string | null;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface LastRun {
  status: AutomationStatus;
  trigger?: AutomationTrigger;
  startedAt: string;
  finishedAt?: string | null;
  summary: string;
}

export interface CategoryFunction {
  job: AutomationJob;
  supported: boolean;
  enabled: boolean;
  source: string | null;
  lastRun: LastRun | null;
  running?: boolean;
}

export interface CategoryAutomations {
  category: string;
  categoryName: string;
  functions: CategoryFunction[];
}

export interface RunFilter {
  job: AutomationJob | null;
  category: string | null;
  onlyErrors: boolean;
  page: number;
}

export const STATUS_LABELS: Record<AutomationStatus, string> = {
  SUCCESS: 'Sucesso',
  ERROR: 'Erro',
  NOTHING_TO_DO: 'Nada a fazer',
  SKIPPED: 'Pulada',
};

export const STATUS_SEVERITY: Record<AutomationStatus, 'success' | 'danger' | 'secondary' | 'warn'> = {
  SUCCESS: 'success',
  ERROR: 'danger',
  NOTHING_TO_DO: 'secondary',
  SKIPPED: 'warn',
};

export const TRIGGER_LABELS: Record<AutomationTrigger, string> = {
  SCHEDULE: 'Agendado',
  STARTUP: 'Ao iniciar',
  MANUAL: 'Manual',
};

const WHEN = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });

/** The API may send a time without zone; those are Brasília (UTC-3, no daylight saving since 2019). */
function parseTime(value: string | null | undefined): Date | null {
  if (!value) return null;
  const zoned = /(Z|[+-]\d\d:?\d\d)$/i.test(value);
  const date = new Date(zoned ? value : `${value}-03:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function brasiliaTime(value: string | null | undefined): string {
  const date = parseTime(value);
  return date ? WHEN.format(date) : '';
}

export function runDuration(startedAt: string, finishedAt: string | null | undefined): string {
  const start = parseTime(startedAt);
  const end = parseTime(finishedAt);
  if (!start || !end || end < start) return '';
  const seconds = Math.round((end.getTime() - start.getTime()) / 1000);
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  return seconds % 60 ? `${minutes} min ${seconds % 60} s` : `${minutes} min`;
}
