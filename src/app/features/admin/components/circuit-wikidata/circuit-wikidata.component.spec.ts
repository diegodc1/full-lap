import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { CircuitInfoRun } from '../../models/circuit-info.model';
import { AdminCircuitInfoService } from '../../services/admin-circuit-info.service';
import { CircuitWikidataComponent } from './circuit-wikidata.component';

const CANDIDATES = Array.from({ length: 6 }, (_, i) => ({ id: `Q${i + 1}`, label: `Circuito ${i + 1}`, description: 'autódromo' }));

describe('CircuitWikidataComponent', () => {
  let api: jasmine.SpyObj<AdminCircuitInfoService>;
  let fixture: ComponentFixture<CircuitWikidataComponent>;
  let control: FormControl<string | null>;
  const el = () => fixture.nativeElement as HTMLElement;
  const buttons = () => [...el().querySelectorAll<HTMLButtonElement>('.buttons button')].map(b => b.textContent!.trim());

  const render = (circuitId: string | null, savedId: string | null) => {
    fixture.componentRef.setInput('circuitId', circuitId);
    fixture.componentRef.setInput('savedId', savedId);
    fixture.detectChanges();
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<AdminCircuitInfoService>('AdminCircuitInfoService', ['suggestions', 'fetch']);
    TestBed.configureTestingModule({
      imports: [CircuitWikidataComponent],
      providers: [{ provide: AdminCircuitInfoService, useValue: api }],
    });
    fixture = TestBed.createComponent(CircuitWikidataComponent);
    control = new FormControl<string | null>('');
    fixture.componentRef.setInput('control', control);
  });

  it('offers suggestions only for a saved circuit without an item, and the read once it has one', () => {
    render(null, null);
    expect(buttons()).toEqual([]);
    render('c1', null);
    expect(buttons()).toEqual(['Sugerir pela Wikidata']);
    render('c1', 'Q171387');
    expect(buttons()).toEqual(['Buscar dados']);
  });

  it('shows at most five candidates with a link each, and fills the field with the one picked', () => {
    api.suggestions.and.returnValue(of(CANDIDATES));
    render('c1', null);
    fixture.componentInstance.suggest();
    fixture.detectChanges();
    const items = el().querySelectorAll('.candidates li');
    expect(items.length).toBe(5);
    expect(items[0].querySelector('a')?.getAttribute('href')).toBe('https://www.wikidata.org/wiki/Q1');
    expect(items[0].textContent).toContain('autódromo');
    items[1].querySelector<HTMLButtonElement>('.pick')!.click();
    fixture.detectChanges();
    expect(control.value).toBe('Q2');
    expect(el().querySelector('.candidates')).toBeNull();
    expect(el().textContent).toContain('Salve o circuito');
  });

  it('shows the API reason when it refuses', () => {
    api.suggestions.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { message: 'Circuito já tem wikidataId: Q1' } })));
    render('c1', null);
    fixture.componentInstance.suggest();
    fixture.detectChanges();
    expect(el().querySelector('.err')?.textContent).toContain('Circuito já tem wikidataId: Q1');
  });

  it('starts the read for this circuit', () => {
    api.fetch.and.returnValue(of({ running: true } as CircuitInfoRun));
    render('c1', 'Q171387');
    fixture.componentInstance.fetch();
    fixture.detectChanges();
    expect(api.fetch).toHaveBeenCalledOnceWith('c1');
    expect(el().textContent).toContain('Propostas de circuito');
  });
});
