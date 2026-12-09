import { HttpErrorResponse } from '@angular/common/http';
import { byYearDesc, CircuitWinner, linkText, moved, suggestionError } from './circuit-content.model';

const failure = (status: number, message?: string) =>
  new HttpErrorResponse({ status, error: message ? { message } : null });

describe('circuit content', () => {
  it('explains each Gemini failure in plain words', () => {
    expect(suggestionError(failure(429))).toContain('cota do Gemini acabou');
    expect(suggestionError(failure(503))).toContain('não está configurado');
    expect(suggestionError(failure(502))).toContain('não respondeu');
    expect(suggestionError(failure(0))).toBe('Sem conexão com a API.');
    expect(suggestionError(failure(400, 'Circuito sem página na Wikipedia'))).toBe('Circuito sem página na Wikipedia');
    expect(suggestionError(failure(500))).toBe('Não foi possível buscar sugestões.');
  });

  it('moves an item one place and refuses to move past either end', () => {
    expect(moved(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moved(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
    expect(moved(['a', 'b'], 0, -1)).toBeNull();
    expect(moved(['a', 'b'], 1, 1)).toBeNull();
  });

  it('orders winners from the newest year, then by category', () => {
    const w = (year: number, category: string) => ({ year, category } as CircuitWinner);
    expect([w(2023, 'B'), w(2024, 'B'), w(2024, 'A')].sort(byYearDesc).map(x => `${x.year}${x.category}`))
      .toEqual(['2024A', '2024B', '2023B']);
  });

  it('shows a link with its accents and keeps a malformed one as it is', () => {
    expect(linkText('https://pt.wikipedia.org/wiki/Aut%C3%B3dromo')).toBe('https://pt.wikipedia.org/wiki/Autódromo');
    expect(linkText('https://x.org/%E0%A4%A')).toBe('https://x.org/%E0%A4%A');
  });
});
