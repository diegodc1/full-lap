import { HttpErrorResponse } from '@angular/common/http';
import { apiMessage } from './circuit-info.model';

export const FACT_MAX = 280;

export interface CircuitFact {
  id: string;
  text: string;
  sourceUrl: string;
  position: number;
}

export interface CircuitFactRequest {
  text: string;
  sourceUrl: string;
}

export interface FactSuggestion {
  text: string;
  quote: string;
  sourceUrl: string;
}

export interface FactSuggestions {
  sourceUrl: string | null;
  suggestions: FactSuggestion[];
  discarded: number;
}

export interface CircuitWinner {
  id: string;
  year: number;
  category: string;
  driver: string;
  sourceUrl: string | null;
  automatic: boolean;
}

export interface CircuitWinnerRequest {
  year: number;
  category: string;
  driver: string;
  sourceUrl: string | null;
}

/** The API turns Gemini's failures into 503 (no key), 429 (quota) and 502 (any other). */
export function suggestionError(err: HttpErrorResponse): string {
  switch (err.status) {
    case 0: return 'Sem conexão com a API.';
    case 429: return 'A cota do Gemini acabou por agora. Tente de novo mais tarde ou escreva a curiosidade à mão.';
    case 503: return 'Sugestões com IA indisponíveis: o Gemini não está configurado na API.';
    case 502: return 'O Gemini não respondeu. Tente de novo em alguns minutos.';
    default: return apiMessage(err) ?? 'Não foi possível buscar sugestões.';
  }
}

/** The list with one item moved by one place, or null when it is already at that end. */
export function moved<T>(list: readonly T[], index: number, step: -1 | 1): T[] | null {
  const target = index + step;
  if (target < 0 || target >= list.length) return null;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export const byYearDesc = (a: CircuitWinner, b: CircuitWinner): number =>
  b.year - a.year || a.category.localeCompare(b.category, 'pt-BR');

/** Shows "Autódromo" instead of "Aut%C3%B3dromo" in a link's text; the href stays encoded. */
export function linkText(url: string): string {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
}
