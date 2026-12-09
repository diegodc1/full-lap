import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { CircuitWinner } from '../../models/circuit-content.model';
import { AdminCircuitInfoService } from '../../services/admin-circuit-info.service';
import { CircuitWinnersComponent } from './circuit-winners.component';

const winner = (over: Partial<CircuitWinner>): CircuitWinner =>
  ({ id: 'w1', year: 2024, category: 'Stock Car Pro Series', driver: 'Gabriel Casagrande', sourceUrl: null, automatic: false, ...over });

describe('CircuitWinnersComponent', () => {
  let api: jasmine.SpyObj<AdminCircuitInfoService>;
  let fixture: ComponentFixture<CircuitWinnersComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const rows = () => [...el().querySelectorAll('.items .body p')].map(p => p.textContent!.trim());
  const button = (label: string) => [...el().querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent!.includes(label))!;
  const type = (name: string, value: string) => {
    const input = el().querySelector<HTMLInputElement>(`input[formControlName=${name}]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<AdminCircuitInfoService>('AdminCircuitInfoService', ['winners', 'createWinner', 'updateWinner', 'deleteWinner']);
    api.winners.and.returnValue(of([
      winner({ id: 'w1', year: 2023 }),
      winner({ id: 'w2', year: 2024, category: 'Fórmula 1', driver: 'Max Verstappen', automatic: true, sourceUrl: 'https://www.wikidata.org/wiki/Q1' }),
    ]));
    TestBed.configureTestingModule({
      imports: [CircuitWinnersComponent],
      providers: [{ provide: AdminCircuitInfoService, useValue: api }],
    });
    fixture = TestBed.createComponent(CircuitWinnersComponent);
    fixture.componentRef.setInput('circuitId', 'c1');
    fixture.detectChanges();
  });

  it('lists the newest first and keeps automatic rows read only', () => {
    expect(rows()).toEqual(['2024 · Fórmula 1 · Max Verstappen', '2023 · Stock Car Pro Series · Gabriel Casagrande']);
    const [auto, manual] = el().querySelectorAll('.items .item');
    expect(auto.querySelector('.tag')?.textContent).toContain('Automático');
    expect(auto.querySelector('button')).toBeNull();
    expect(manual.querySelector('button[aria-label="Editar"]')).not.toBeNull();
  });

  it('creates a manual winner with an optional https source', () => {
    api.createWinner.and.returnValue(of(winner({ id: 'w3', year: 2025, driver: 'Felipe Fraga' })));
    button('Novo vencedor').click();
    fixture.detectChanges();
    type('year', '2025');
    type('category', ' Stock Car Pro Series ');
    type('driver', 'Felipe Fraga');
    button('Salvar vencedor').click();
    fixture.detectChanges();
    expect(api.createWinner).toHaveBeenCalledWith('c1', { year: 2025, category: 'Stock Car Pro Series', driver: 'Felipe Fraga', sourceUrl: null });
    expect(rows()[0]).toBe('2025 · Stock Car Pro Series · Felipe Fraga');
  });

  it('refuses a source that is not https', () => {
    button('Novo vencedor').click();
    fixture.detectChanges();
    type('year', '2025');
    type('category', 'Stock Car');
    type('driver', 'X');
    type('sourceUrl', 'http://example.com');
    button('Salvar vencedor').click();
    expect(api.createWinner).not.toHaveBeenCalled();
  });

  it('edits and deletes a manual winner, showing the API reason on failure', () => {
    api.updateWinner.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { message: 'Vencedor automático' } })));
    el().querySelector<HTMLButtonElement>('button[aria-label="Editar"]')!.click();
    fixture.detectChanges();
    button('Salvar vencedor').click();
    fixture.detectChanges();
    expect(api.updateWinner).toHaveBeenCalledWith('c1', 'w1', jasmine.objectContaining({ year: 2023 }));
    expect(el().querySelector('.err')?.textContent).toContain('Vencedor automático');

    api.deleteWinner.and.returnValue(of(undefined));
    button('Cancelar').click();
    fixture.detectChanges();
    el().querySelector<HTMLButtonElement>('button[aria-label="Apagar"]')!.click();
    fixture.detectChanges();
    button('Apagar').click();
    fixture.detectChanges();
    expect(api.deleteWinner).toHaveBeenCalledWith('c1', 'w1');
    expect(rows().length).toBe(1);
  });
});
