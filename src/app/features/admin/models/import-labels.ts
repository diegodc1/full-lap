import { signal } from '@angular/core';
import { ProposalAction, RunStatus } from './import.model';

export const ACTION_LABELS: Record<ProposalAction, string> = {
  NEW: 'Novo',
  CHANGED: 'Alterado',
  REMOVED: 'Removido',
};

export const RUN_STATUS_LABELS: Record<RunStatus, string> = {
  RUNNING: 'Rodando',
  SUCCESS: 'Concluída',
  FAILED: 'Falhou',
};

const CATEGORY_LABELS: Record<string, string> = {
  FORMULA1: 'Fórmula 1',
  FIA_FORMULA2: 'Fórmula 2',
  FIA_FORMULA3: 'Fórmula 3',
  FORMULA_INDY: 'Fórmula Indy',
  FORMULA_E: 'Fórmula E',
  MOTO_GP: 'MotoGP',
  STOCK_CAR: 'Stock Car',
  NASCAR_BRASIL: 'Nascar Brasil',
  PORSCHE_CUP: 'Porsche Cup',
  COPA_TRUCK: 'Copa Truck',
  WEC: 'WEC',
};

const apiLabels = signal<Record<string, string>>({});

/** Keeps the API's names, so a key added after this file still shows a readable label. */
export const rememberCategoryLabels = (keys: { key: string; label: string }[]) =>
  apiLabels.update(known => ({ ...known, ...Object.fromEntries(keys.map(k => [k.key, k.label])) }));

export const categoryLabel = (key: string, fallback = key) => CATEGORY_LABELS[key] ?? apiLabels()[key] ?? fallback;

const CATEGORY_MARKS: Record<string, { short: string; color: string }> = {
  FORMULA1: { short: 'F1', color: '#E10600' },
  FIA_FORMULA2: { short: 'F2', color: '#0090D0' },
  FIA_FORMULA3: { short: 'F3', color: '#E9A23B' },
  FORMULA_INDY: { short: 'INDY', color: '#2459D6' },
  FORMULA_E: { short: 'FE', color: '#14B8A6' },
  MOTO_GP: { short: 'GP', color: '#D92D4B' },
  STOCK_CAR: { short: 'SC', color: '#F2C200' },
  NASCAR_BRASIL: { short: 'NB', color: '#FF8A3D' },
  PORSCHE_CUP: { short: 'PC', color: '#C9A16E' },
  COPA_TRUCK: { short: 'CT', color: '#5CC657' },
};

/** Short name and colour that mark a category, like the app's category chips. */
export const categoryMark = (key: string) =>
  CATEGORY_MARKS[key] ?? { short: key.slice(0, 2), color: '#5B8CFF' };

export const ACTION_ICONS: Record<ProposalAction, string> = {
  NEW: 'pi pi-plus-circle',
  CHANGED: 'pi pi-pencil',
  REMOVED: 'pi pi-trash',
};
