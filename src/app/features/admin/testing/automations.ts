import { AutomationJobInfo, AutomationRun, CategoryAutomations, Page } from '../models/automation.model';

export const JOBS: AutomationJobInfo[] = [
  { job: 'CALENDAR_IMPORT', label: 'Calendário', schedule: 'Seg e ter às 9h', globallyEnabled: false, perCategory: true },
  {
    job: 'STANDINGS', label: 'Classificação', schedule: 'Seg às 10h', globallyEnabled: true, perCategory: true, running: false,
    lastRun: {
      status: 'SUCCESS', trigger: 'MANUAL', startedAt: '2026-12-14T10:00:00', finishedAt: '2026-12-14T10:02:03',
      summary: '3 categorias atualizadas',
    },
  },
  { job: 'CIRCUIT_INFO', label: 'Circuitos', schedule: 'Todo dia 1º', globallyEnabled: true, perCategory: false },
  { job: 'TRANSMISSIONS', label: 'Onde assistir', schedule: 'Seg às 6h', globallyEnabled: true, perCategory: false },
];

export const ROWS: CategoryAutomations[] = [
  {
    category: 'FORMULA1',
    categoryName: 'Fórmula 1',
    functions: [
      { job: 'CALENDAR_IMPORT', supported: true, enabled: true, source: 'Site oficial da F1', lastRun: null },
      {
        job: 'STANDINGS', supported: true, enabled: true, source: 'Site oficial da F1',
        lastRun: { status: 'ERROR', startedAt: '2026-12-14T10:00:00', summary: 'Falhou' },
      },
    ],
  },
  {
    category: 'STOCK_CAR',
    categoryName: 'Stock Car',
    functions: [
      { job: 'CALENDAR_IMPORT', supported: true, enabled: false, source: null, lastRun: null },
      { job: 'STANDINGS', supported: false, enabled: true, source: null, lastRun: null },
    ],
  },
];

export const RUN: AutomationRun = {
  id: 'r1', job: 'STANDINGS', category: 'FORMULA1', categoryName: 'Fórmula 1', trigger: 'SCHEDULE', status: 'ERROR',
  startedAt: '2026-12-14T10:00:00', finishedAt: '2026-12-14T10:00:05', summary: 'Falhou ao ler', errorDetail: 'HTTP 503 do site',
};

export const page = (content: AutomationRun[], totalPages = 1, number = 0): Page<AutomationRun> =>
  ({ content, totalElements: content.length, totalPages, number, size: 20 });
