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
};

export const categoryLabel = (key: string, fallback = key) => CATEGORY_LABELS[key] ?? fallback;
