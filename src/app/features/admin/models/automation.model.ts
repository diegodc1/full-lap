export type AutomationJob = 'CALENDAR_IMPORT' | 'SESSION_TIMES' | 'STANDINGS' | 'RACE_RESULTS' | 'CIRCUIT_INFO';
export type AutomationStatus = 'SUCCESS' | 'ERROR' | 'NOTHING_TO_DO' | 'SKIPPED';
export type AutomationTrigger = 'SCHEDULE' | 'STARTUP' | 'MANUAL';

export interface AutomationJobInfo {
  job: AutomationJob;
  label: string;
  schedule: string;
  globallyEnabled: boolean;
  perCategory: boolean;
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
  startedAt: string;
  summary: string;
}

export interface CategoryFunction {
  job: AutomationJob;
  supported: boolean;
  enabled: boolean;
  source: string | null;
  lastRun: LastRun | null;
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
export function brasiliaTime(value: string | null | undefined): string {
  if (!value) return '';
  const zoned = /(Z|[+-]\d\d:?\d\d)$/i.test(value);
  const date = new Date(zoned ? value : `${value}-03:00`);
  return Number.isNaN(date.getTime()) ? '' : WHEN.format(date);
}
