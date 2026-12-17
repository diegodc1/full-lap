import { TestBed } from '@angular/core/testing';
import { RaceResult } from '../../../../models/event.model';
import { RaceResultComponent, splitDriverName } from './race-result.component';

describe('RaceResultComponent', () => {
  function render(result: RaceResult, color?: string): HTMLElement {
    const fixture = TestBed.createComponent(RaceResultComponent);
    fixture.componentRef.setInput('result', result);
    fixture.componentRef.setInput('color', color);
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
    source: { name: 'Wikidata', url: 'https://www.wikidata.org/wiki/Q115480543' },
  };

  it('puts the winner surname in the headline with team, figures, podium and source', () => {
    const page = render(full);

    expect(page.querySelector('h2')?.textContent).toBe('Vencedor');
    expect(page.querySelector('.first-name')?.textContent).toBe('Lando');
    expect(page.querySelector('.last-name')?.textContent).toBe('Norris');
    expect(page.querySelector('.team')?.textContent).toBe('McLaren');
    expect(text(page, '.stat dt')).toEqual(['Pole position McLaren', 'Volta mais rápida Max Verstappen', 'Voltas', 'Tempo total']);
    expect(text(page, '.stat dd')).toEqual(['Lando Norris', '1:12.400', '71', '1:32:01.596']);
    expect(text(page, '.podium li')).toEqual(['2º Kimi Antonelli Mercedes', '3º Max Verstappen Red Bull']);
    const source = page.querySelector<HTMLAnchorElement>('app-source-credit a');
    expect(source?.textContent).toBe('Wikidata');
    expect(source?.href).toBe('https://www.wikidata.org/wiki/Q115480543');
  });

  it('is complete with only the winner', () => {
    const page = render({ winner: { position: 1, driver: 'Álex Palou' }, source: { name: 'Vencedores do circuito (Full Lap)' } });

    expect(page.querySelector('.first-name')?.textContent).toBe('Álex');
    expect(page.querySelector('.last-name')?.textContent).toBe('Palou');
    expect(page.querySelector('.team')).toBeNull();
    expect(page.querySelector('.stats')).toBeNull();
    expect(page.querySelector('.podium')).toBeNull();
    expect(page.querySelector('app-source-credit a')).toBeNull();
    expect(page.querySelector('.credit')?.textContent).toBe('Fonte: Vencedores do circuito (Full Lap)');
  });

  it('shows the fastest lap driver when the lap time is unknown', () => {
    const page = render({ winner: { position: 1, driver: 'X' }, fastestLap: { driver: 'Oscar Piastri' } });

    expect(text(page, '.stat dt')).toEqual(['Volta mais rápida']);
    expect(text(page, '.stat dd')).toEqual(['Oscar Piastri']);
  });

  it('marks the card with the category color, and only with a valid one', () => {
    const host = (color: string) => render({ winner: { position: 1, driver: 'X' } }, color);

    expect(host('#E10600').style.getPropertyValue('--category-color')).toBe('#E10600');
    expect(host('red;background:url(x)').style.getPropertyValue('--category-color')).not.toContain('url');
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

describe('splitDriverName', () => {
  it('keeps the last word as the surname', () => {
    expect(splitDriverName('Andrea Kimi Antonelli')).toEqual({ first: 'Andrea Kimi', last: 'Antonelli' });
    expect(splitDriverName(' Senna ')).toEqual({ first: '', last: 'Senna' });
  });

  it('keeps a suffix with the surname', () => {
    expect(splitDriverName('Nelson Piquet Jr.')).toEqual({ first: 'Nelson', last: 'Piquet Jr.' });
  });
});
