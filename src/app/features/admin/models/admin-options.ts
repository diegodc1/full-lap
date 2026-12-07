import { CategoryType, PlatformType, SessionType } from './admin.model';

export interface Option<T = string> {
  value: T;
  label: string;
}

/** The API's ECategory keys, with their display names. */
export const CATEGORY_KEYS: Option[] = [
  { value: 'FORMULA1', label: 'Fórmula 1' },
  { value: 'FIA_FORMULA2', label: 'FIA Fórmula 2' },
  { value: 'FIA_FORMULA3', label: 'FIA Fórmula 3' },
  { value: 'FORMULA_INDY', label: 'Fórmula Indy' },
  { value: 'FORMULA_E', label: 'Fórmula E' },
  { value: 'MOTO_GP', label: 'MotoGP' },
  { value: 'WTCR', label: 'World Touring Car Cup' },
  { value: 'RALLY_DAKAR', label: 'Rally Dakar' },
  { value: 'WRC', label: 'World Rally Championship' },
  { value: 'IMSA', label: 'IMSA SportsCar Championship' },
  { value: 'V8_SUPERCARS', label: 'V8 Supercars' },
  { value: 'NASCAR_BRASIL', label: 'Nascar Brasil' },
  { value: 'STOCK_CAR', label: 'Stock Car' },
  { value: 'PORSCHE_CUP', label: 'Porsche Cup Brasil' },
  { value: 'FORMULA_MERCOSUL', label: 'Fórmula Mercosul' },
  { value: 'COPA_TRUCK', label: 'Copa Truck' },
  { value: 'FORMULA_TRUCK', label: 'Fórmula Truck' },
  { value: 'COPA_HB20', label: 'Copa HB20' },
  { value: 'TURISMO_NACIONAL', label: 'Turismo Nacional' },
];

export const CATEGORY_TYPES: Option<CategoryType>[] = [
  { value: 'CAR', label: 'Carro' },
  { value: 'MOTORCYCLE', label: 'Moto' },
  { value: 'TRUCK', label: 'Caminhão' },
  { value: 'KART', label: 'Kart' },
  { value: 'RALLY', label: 'Rali' },
];

export const PLATFORM_TYPES: Option<PlatformType>[] = [
  { value: 'TV', label: 'TV' },
  { value: 'YOUTUBE', label: 'YouTube' },
  { value: 'INTERNET', label: 'Internet' },
];

export const SESSION_TYPES: Option<SessionType>[] = [
  { value: 'PRACTICE', label: 'Treino livre' },
  { value: 'QUALIFYING', label: 'Classificação' },
  { value: 'SPRINT_RACE', label: 'Sprint' },
  { value: 'RACE', label: 'Corrida' },
];

export const labelOf = <T>(options: Option<T>[], value: T | null | undefined): string =>
  options.find(o => o.value === value)?.label ?? String(value ?? '');
