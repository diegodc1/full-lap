import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Circuit } from '../../../../models/circuit.model';
import { CircuitResultsComponent } from './circuit-results.component';

const BASE = { name: 'Interlagos', description: '', length: 4.3, yearInauguration: 1940, qtdCurves: 15, country: 'Brasil', pathImage: '' };

describe('CircuitResultsComponent', () => {
  let fixture: ComponentFixture<CircuitResultsComponent>;
  const el = (): HTMLElement => fixture.nativeElement;
  const tabs = () => Array.from(el().querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const drivers = () => Array.from(el().querySelectorAll('.driver')).map(d => d.textContent?.trim());
  const render = (circuit: Partial<Circuit>) => {
    fixture = TestBed.createComponent(CircuitResultsComponent);
    fixture.componentRef.setInput('circuit', { ...BASE, ...circuit });
    fixture.detectChanges();
  };

  it('shows one tab per category with data, F1 first and selected', () => {
    render({
      lapRecords: [{ category: 'Stock Car', time: '1:19.000', driver: 'A', year: 2023 },
        { category: 'Fórmula 1', categoryShort: 'F1', time: '1:10.540', driver: 'Valtteri Bottas', year: 2018 }],
      recentWinners: [{ year: 2024, category: 'Fórmula 1', driver: 'Max' }, { year: 2023, category: 'Fórmula 1', driver: 'Lewis' },
        { year: 2024, category: 'Stock Car', driver: 'Gabriel' }],
    });
    expect(tabs().map(t => t.textContent?.trim())).toEqual(['Fórmula 1', 'Stock Car']);
    expect(el().querySelector('.time')?.textContent).toBe('1:10.540');
    expect(drivers()).toEqual(['Max', 'Lewis']);
    expect(el().querySelector('[role="tabpanel"]')?.getAttribute('aria-labelledby')).toBe(tabs()[0].id);
  });

  it('switches record and winners when another category is picked', () => {
    render({
      lapRecords: [{ category: 'Fórmula 1', time: '1:10.540' }],
      recentWinners: [{ year: 2024, category: 'MotoGP', driver: 'Pecco' }],
    });
    tabs()[1].click();
    fixture.detectChanges();
    expect(el().querySelector('.time')).toBeNull();
    expect(drivers()).toEqual(['Pecco']);
    expect(el().querySelector('[role="tabpanel"]')?.getAttribute('aria-labelledby')).toBe(tabs()[1].id);
  });

  it('shows one tab when the record and a winner say F1 and another winner says Fórmula 1', () => {
    render({
      lapRecords: [{ category: 'F1', time: '1:10.540' }],
      recentWinners: [{ year: 2024, category: 'Fórmula 1', driver: 'Max' }, { year: 2023, category: 'F1', driver: 'Lewis' }],
    });
    expect(tabs().map(t => t.textContent?.trim())).toEqual(['Fórmula 1']);
    expect(el().querySelector('.time')?.textContent).toBe('1:10.540');
    expect(drivers()).toEqual(['Max', 'Lewis']);
  });

  it('shows a short note instead of tabs when no category has a record or winners', () => {
    render({ lapRecords: [], recentWinners: [] });
    expect(tabs().length).toBe(0);
    expect(el().querySelector('[role="tabpanel"]')).toBeNull();
    expect(el().querySelector('.no-data')?.textContent).toContain('Ainda não temos recorde nem vencedores deste circuito');
  });

  it('works with only the old fields', () => {
    render({ lapRecordTime: '1:10.540', lapRecordCategory: 'Fórmula 1', recentWinners: [{ year: 2024, category: 'Fórmula 1', driver: 'Max' }] });
    expect(tabs().length).toBe(1);
    expect(el().querySelector('.time')?.textContent).toBe('1:10.540');
    expect(drivers()).toEqual(['Max']);
  });
});
