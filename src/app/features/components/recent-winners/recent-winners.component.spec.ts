import { TestBed } from '@angular/core/testing';
import { RecentWinnersComponent } from './recent-winners.component';

describe('RecentWinnersComponent', () => {
  it('lists each winner with the year, in the order given', () => {
    const fixture = TestBed.createComponent(RecentWinnersComponent);
    fixture.componentRef.setInput('winners', [
      { year: 2025, category: 'Fórmula 1', driver: 'Lando Norris' },
      { year: 2024, category: 'Fórmula 1', driver: 'Carlos Sainz Jr.' },
    ]);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const rows = Array.from(el.querySelectorAll<HTMLTableRowElement>('tbody tr')).map(r => Array.from(r.cells).map(c => c.textContent).join(' '));
    expect(rows).toEqual(['2025 Lando Norris', '2024 Carlos Sainz Jr.']);
    expect(el.querySelector('caption')?.textContent).toBe('Últimos vencedores');
  });
});
