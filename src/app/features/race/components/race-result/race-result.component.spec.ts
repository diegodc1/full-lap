import { TestBed } from '@angular/core/testing';
import { RaceResult } from '../../../../models/event.model';
import { RaceResultComponent } from './race-result.component';

describe('RaceResultComponent', () => {
  function render(result: RaceResult): HTMLElement {
    const fixture = TestBed.createComponent(RaceResultComponent);
    fixture.componentRef.setInput('result', result);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const text = (page: HTMLElement, selector: string) =>
    [...page.querySelectorAll(selector)].map(e =>
      [...e.childNodes].filter(n => n.nodeType !== Node.COMMENT_NODE).map(n => n.textContent?.trim()).filter(Boolean).join(' '));

  const full: RaceResult = {
    winner: { position: 1, driver: 'Lando Norris', team: 'McLaren' },
    podium: [
      { position: 1, driver: 'Lando Norris', team: 'McLaren' },
      { position: 2, driver: 'Kimi Antonelli', team: 'Mercedes' },
      { position: 3, driver: 'Max Verstappen', team: 'Red Bull' },
    ],
    pole: { position: 1, driver: 'Lando Norris', team: 'McLaren' },
    fastestLap: { driver: 'Max Verstappen', time: '1:12.400' },
    laps: 71,
    winnerTime: '1:32:01.596',
    source: { name: 'Jolpica F1', url: 'https://api.jolpi.ca/ergast/f1/2025/21/results.json' },
  };

  it('highlights the winner and lists second and third, pole, fastest lap, laps, time and source', () => {
    const page = render(full);

    expect(page.querySelector('h2')?.textContent).toBe('Resultado');
    expect(page.querySelector('.winner-name')?.textContent).toBe('Lando Norris');
    expect(page.querySelector('.winner .team')?.textContent).toBe('McLaren');
    expect(text(page, '.podium li')).toEqual(['2º Kimi Antonelli Mercedes', '3º Max Verstappen Red Bull']);
    expect(text(page, '.stat dt')).toEqual(['Pole position', 'Volta mais rápida', 'Voltas', 'Tempo total']);
    expect(text(page, '.stat dd')).toEqual(['Lando Norris McLaren', 'Max Verstappen 1:12.400', '71', '1:32:01.596']);
    const source = page.querySelector<HTMLAnchorElement>('app-source-credit a');
    expect(source?.textContent).toBe('Jolpica F1');
    expect(source?.href).toBe('https://api.jolpi.ca/ergast/f1/2025/21/results.json');
  });

  it('shows only what is known', () => {
    const page = render({ winner: { position: 1, driver: 'Felipe Fraga' }, source: { name: 'Vencedores do circuito (Full Lap)' } });

    expect(page.querySelector('.winner-name')?.textContent).toBe('Felipe Fraga');
    expect(page.querySelector('.winner .team')).toBeNull();
    expect(page.querySelector('.podium')).toBeNull();
    expect(page.querySelector('.stats')).toBeNull();
    expect(page.querySelector('app-source-credit a')).toBeNull();
    expect(page.querySelector('.credit')?.textContent).toBe('Fonte: Vencedores do circuito (Full Lap)');
  });

  it('never turns a stored source into a script link', () => {
    const page = render({ winner: { position: 1, driver: 'X' }, source: { name: 'Fonte', url: 'javascript:alert(1)' } });

    expect(page.querySelector('a')).toBeNull();
    expect(page.querySelector('.credit')?.textContent).toBe('Fonte: Fonte');
  });

  it('renders nothing without a winner', () => {
    const page = render({ laps: 30 });

    expect(page.querySelector('section')).toBeNull();
  });
});
