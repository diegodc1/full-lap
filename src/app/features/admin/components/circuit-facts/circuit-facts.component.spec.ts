import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { CircuitFact, FactSuggestions } from '../../models/circuit-content.model';
import { AdminCircuitInfoService } from '../../services/admin-circuit-info.service';
import { CircuitFactsComponent } from './circuit-facts.component';

const fact = (id: string, position: number, text = `Fato ${id}`): CircuitFact =>
  ({ id, text, sourceUrl: 'https://pt.wikipedia.org/wiki/Interlagos', position });

const SUGGESTIONS: FactSuggestions = {
  sourceUrl: 'https://pt.wikipedia.org/wiki/Interlagos',
  suggestions: [
    { text: 'Foi inaugurado em 1940.', quote: 'inaugurado em 12 de maio de 1940', sourceUrl: 'https://pt.wikipedia.org/wiki/Interlagos' },
    { text: 'Sem fonte segura.', quote: 'x', sourceUrl: 'http://example.com' },
  ],
  discarded: 2,
};

describe('CircuitFactsComponent', () => {
  let api: jasmine.SpyObj<AdminCircuitInfoService>;
  let fixture: ComponentFixture<CircuitFactsComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const texts = () => [...el().querySelectorAll('.items[aria-label="Curiosidades"] .body p')].map(p => p.textContent);
  const click = (selector: string, index = 0) => {
    el().querySelectorAll<HTMLButtonElement>(selector)[index].click();
    fixture.detectChanges();
  };
  const button = (label: string) => [...el().querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent!.includes(label))!;
  const type = (selector: string, value: string) => {
    const input = el().querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<AdminCircuitInfoService>('AdminCircuitInfoService',
      ['facts', 'createFact', 'updateFact', 'orderFacts', 'deleteFact', 'suggestFacts']);
    api.facts.and.returnValue(of([fact('b', 1), fact('a', 0)]));
    TestBed.configureTestingModule({
      imports: [CircuitFactsComponent],
      providers: [{ provide: AdminCircuitInfoService, useValue: api }],
    });
    fixture = TestBed.createComponent(CircuitFactsComponent);
    fixture.componentRef.setInput('circuitId', 'c1');
    fixture.detectChanges();
  });

  it('lists the curiosities in their saved order, each with its source link', () => {
    expect(api.facts).toHaveBeenCalledWith('c1');
    expect(texts()).toEqual(['Fato a', 'Fato b']);
    const link = el().querySelector<HTMLAnchorElement>('.body a')!;
    expect(link.href).toBe('https://pt.wikipedia.org/wiki/Interlagos');
    expect(link.rel).toBe('noopener noreferrer');
  });

  it('creates a curiosity from the editor and refuses a source without https', () => {
    api.createFact.and.returnValue(of(fact('c', 2, 'Novo')));
    button('Nova curiosidade').click();
    fixture.detectChanges();
    type('textarea', 'Novo');
    type('input[type=url]', 'http://example.com');
    button('Salvar curiosidade').click();
    fixture.detectChanges();
    expect(api.createFact).not.toHaveBeenCalled();
    expect(el().textContent).toContain('Informe o link https da fonte.');

    type('input[type=url]', 'https://example.com/x');
    button('Salvar curiosidade').click();
    fixture.detectChanges();
    expect(api.createFact).toHaveBeenCalledWith('c1', { text: 'Novo', sourceUrl: 'https://example.com/x' });
    expect(texts()).toEqual(['Fato a', 'Fato b', 'Novo']);
    expect(el().querySelector('.editor')).toBeNull();
  });

  it('saves on Enter in a field instead of submitting the circuit form', () => {
    api.createFact.and.returnValue(of(fact('c', 2)));
    button('Nova curiosidade').click();
    fixture.detectChanges();
    type('textarea', 'Novo');
    type('input[type=url]', 'https://example.com/x');
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    el().querySelector('input[type=url]')!.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBeTrue();
    expect(api.createFact).toHaveBeenCalled();
  });

  it('edits a curiosity in place', () => {
    api.updateFact.and.returnValue(of(fact('a', 0, 'Editado')));
    click('button[aria-label="Editar"]');
    expect((el().querySelector('textarea') as HTMLTextAreaElement).value).toBe('Fato a');
    type('textarea', 'Editado');
    button('Salvar curiosidade').click();
    fixture.detectChanges();
    expect(api.updateFact).toHaveBeenCalledWith('c1', 'a', { text: 'Editado', sourceUrl: 'https://pt.wikipedia.org/wiki/Interlagos' });
    expect(texts()).toEqual(['Editado', 'Fato b']);
  });

  it('sends every id in the new order and puts the list back when that fails', () => {
    api.orderFacts.and.returnValue(of([fact('b', 0), fact('a', 1)]));
    click('button[aria-label="Descer"]');
    expect(api.orderFacts).toHaveBeenCalledWith('c1', ['b', 'a']);
    expect(texts()).toEqual(['Fato b', 'Fato a']);

    api.orderFacts.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    click('button[aria-label="Descer"]');
    expect(texts()).toEqual(['Fato b', 'Fato a']);
    expect(el().querySelector('.err')).not.toBeNull();
  });

  it('asks before deleting', () => {
    api.deleteFact.and.returnValue(of(undefined));
    click('button[aria-label="Apagar"]');
    expect(api.deleteFact).not.toHaveBeenCalled();
    button('Apagar').click();
    fixture.detectChanges();
    expect(api.deleteFact).toHaveBeenCalledWith('c1', 'a');
    expect(texts()).toEqual(['Fato b']);
  });

  it('shows each AI suggestion with its literal quote and link, and accepting opens it for editing', () => {
    api.suggestFacts.and.returnValue(of(SUGGESTIONS));
    button('Sugerir com IA').click();
    fixture.detectChanges();
    const items = el().querySelectorAll('.suggestion');
    expect(items.length).toBe(1);
    expect(items[0].querySelector('.quote')?.textContent).toContain('inaugurado em 12 de maio de 1940');
    expect(el().querySelector('.suggestions')?.textContent).toContain('2 sugestões foram descartadas');

    button('Aceitar').click();
    fixture.detectChanges();
    expect((el().querySelector('textarea') as HTMLTextAreaElement).value).toBe('Foi inaugurado em 1940.');
    expect(el().querySelector('.suggestion')).toBeNull();
    expect(api.createFact).not.toHaveBeenCalled();
  });

  it('drops a discarded suggestion', () => {
    api.suggestFacts.and.returnValue(of(SUGGESTIONS));
    button('Sugerir com IA').click();
    fixture.detectChanges();
    button('Descartar').click();
    fixture.detectChanges();
    expect(el().querySelector('.suggestions')).toBeNull();
  });

  it('says plainly when the Gemini quota is over', () => {
    api.suggestFacts.and.returnValue(throwError(() => new HttpErrorResponse({ status: 429 })));
    button('Sugerir com IA').click();
    fixture.detectChanges();
    expect(el().querySelector('.err')?.textContent).toContain('cota do Gemini acabou');
  });
});
