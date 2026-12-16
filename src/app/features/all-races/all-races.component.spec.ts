import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AllRacesComponent } from './all-races.component';
import { raceWeekEvent } from '../home/testing/race-week-event';

describe('AllRacesComponent', () => {
  const setup = () => {
    spyOn(window, 'scrollTo');
    TestBed.configureTestingModule({
      imports: [AllRacesComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AllRacesComponent);
    fixture.detectChanges();
    const raceAt = new Date();
    http.expectOne(req => req.url.includes('/events/week/')).flush([
      raceWeekEvent('GP de São Paulo', raceAt),
      raceWeekEvent('Etapa de Goiânia', raceAt, 'Stock Car'),
    ]);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const names = () => Array.from(el.querySelectorAll('app-card-race-week .name')).map(n => n.textContent?.trim());
    const search = (text: string) => {
      const input = el.querySelector<HTMLInputElement>('input[type=search]')!;
      input.value = text;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    return { el, names, search };
  };

  it('lists the week races once they arrive', () => {
    const { names } = setup();
    expect(names()).toEqual(['GP de São Paulo', 'Etapa de Goiânia']);
  });

  it('filters by category or race name and says when nothing matches', () => {
    const { el, names, search } = setup();
    search('STOCK');
    expect(names()).toEqual(['Etapa de Goiânia']);
    search('wec');
    expect(el.querySelector('.fl-empty')?.textContent).toContain('Nenhuma corrida encontrada para "wec"');
    search('');
    expect(names().length).toBe(2);
  });
});
