import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { RaceComponent } from './race.component';
import { RaceEvent } from '../../models/event.model';

describe('RaceComponent', () => {
  let component: RaceComponent;
  let fixture: ComponentFixture<RaceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RaceComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RaceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  const imported = (overrides: Partial<RaceEvent> = {}): RaceEvent => ({
    id: '1', name: 'Grand Prix of Argentina', description: null as unknown as string,
    dateInitial: '2027-04-09', dateFinal: '2027-04-11', city: 'Buenos Aires',
    country: null as unknown as string, countryFlagCode: null as unknown as string, ...overrides,
  });

  const render = (race: RaceEvent): HTMLElement => {
    component.race = race;
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  it('shows the event name and no broken flag when an imported event has no description or flag', () => {
    const page = render(imported());
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Grand Prix of Argentina');
    expect(page.querySelector('h1 img')).toBeNull();
  });

  it('builds the place without a dangling comma', () => {
    expect(component.racePlace).toBe('');
    render(imported());
    expect(component.racePlace).toBe('Buenos Aires');
  });

  it('completes the place with the circuit country', () => {
    render(imported({ city: 'Austin', circuit: { country: 'Estados Unidos' } as RaceEvent['circuit'] }));
    expect(component.racePlace).toBe('Austin, Estados Unidos');
  });

  it('offers the race alert only before the race', () => {
    component.isRacePast = false;
    expect(render(imported()).querySelector('.reminder')).not.toBeNull();
    component.isRacePast = true;
    expect(render(imported()).querySelector('.reminder')).toBeNull();
  });

  it('says the schedule is not out yet when no session has a time', () => {
    component.sessionsLoaded = true;
    component.scheduleDays = [];
    const empty = render(imported()).querySelector('.no-schedule');
    expect(empty?.textContent).toContain('Programa챌찾o ainda n찾o divulgada');
  });

  const interlagos = { name: 'Interlagos', city: 'S찾o Paulo', country: 'Brasil', latitude: -23.7036, longitude: -46.6997 } as RaceEvent['circuit'];

  it('puts the result above the schedule in the side column once the race is over', () => {
    const result = { winner: { position: 1, driver: 'Lando Norris', team: 'McLaren' } };
    component.isRacePast = true;
    const page = render(imported({ result }));

    const card = page.querySelector('.aside > app-race-result:first-child');
    expect(card?.querySelector('.last-name')?.textContent).toBe('Norris');
    expect(card?.nextElementSibling?.classList).toContain('schedule');
  });

  it('pairs the stretched map with the small cards before the race', () => {
    component.isRacePast = false;
    component.watchGroups = [{ key: 'all', label: null, links: [{ name: 'Band', platformType: 'TV', color: '#000000', href: 'https://band.com.br/', live: false }] }];
    const pair = render(imported({ circuit: interlagos })).querySelector('.main > .facts + .pair');

    expect(pair?.classList).not.toContain('map-only');
    expect(pair?.querySelector('app-race-map')?.classList).toContain('fill');
    expect(pair?.querySelector('.small-cards .reminder')).not.toBeNull();
    expect(pair?.querySelector('.small-cards .where-to-watch')).not.toBeNull();
  });

  it('titles each session when the channels differ between sessions', () => {
    component.isRacePast = false;
    const link = (name: string) => ({ name, platformType: 'INTERNET', color: '#000000', href: `https://${name}.com/`, live: true });
    component.watchGroups = [
      { key: 's1', label: 'Treino � 10:00', links: [link('band')] },
      { key: 's2', label: 'Corrida � 15:00', links: [link('f1tv')] },
    ];
    const page = render(imported({ circuit: interlagos }));

    expect(Array.from(page.querySelectorAll('.watch-session')).map(h => h.textContent)).toEqual(['Treino � 10:00', 'Corrida � 15:00']);
    expect(page.querySelector('.watch-group:last-child a')?.getAttribute('href')).toBe('https://f1tv.com/');
  });

  it('puts the small cards on the left and the map on the right', () => {
    component.isRacePast = false;
    const pair = render(imported({ circuit: interlagos })).querySelector('.pair');

    expect(pair?.firstElementChild?.classList).toContain('small-cards');
    expect(pair?.lastElementChild?.tagName).toBe('APP-RACE-MAP');
  });

  it('orders the small cards as where to watch, forecast, alert and countdown', () => {
    component.isRacePast = false;
    component.showWeather = true;
    component.showCountdown = true;
    component.watchGroups = [{ key: 'all', label: null, links: [{ name: 'Band', platformType: 'TV', color: '#000000', href: 'https://band.com.br/', live: false }] }];
    const cards = Array.from(render(imported()).querySelectorAll('.small-cards > *'));

    const kinds = ['where-to-watch', 'forecast', 'reminder', 'countdown'];

    expect(cards.map(card => kinds.find(kind => card.classList.contains(kind))))
      .toEqual(kinds);
  });

  it('opens the alert over the page without changing its height', async () => {
    component.isRacePast = false;
    component.showCountdown = true;
    const page = render(imported());
    const layout = page.querySelector('.race') as HTMLElement;
    const height = layout.offsetHeight;

    (page.querySelector('app-race-alert .toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(page.querySelector('app-race-alert .alert-popover')).not.toBeNull();
    expect(layout.offsetHeight).toBe(height);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(page.querySelector('app-race-alert .alert-popover')).toBeNull();
  });

  it('gives the whole row to the map when there are no small cards', () => {
    component.isRacePast = true;
    const pair = render(imported({ circuit: interlagos })).querySelector('.pair');

    expect(pair?.classList).toContain('map-only');
    expect(pair?.querySelector('app-race-map')).not.toBeNull();
    expect(pair?.querySelector('.small-cards')).toBeNull();
  });

  it('gives the whole row to the small cards when there is no map', () => {
    component.isRacePast = false;
    const pair = render(imported()).querySelector('.pair');

    expect(pair?.classList).toContain('cards-only');
    expect(pair?.querySelector('app-race-map')).toBeNull();
    expect(pair?.querySelector('.small-cards .reminder')).not.toBeNull();
  });

  it('leaves out the map row when there is neither map nor small card', () => {
    component.isRacePast = true;
    expect(render(imported()).querySelector('.pair')).toBeNull();
  });

  it('keeps the circuit in the main column below the map row', () => {
    const page = render(imported({ circuit: interlagos }));
    expect(page.querySelector('.main > .pair ~ app-circuit-panel')).not.toBeNull();
  });

  it('shows no result card before the race or when there is no result', () => {
    component.isRacePast = false;
    expect(render(imported({ result: { winner: { position: 1, driver: 'X' } } })).querySelector('app-race-result')).toBeNull();
    component.isRacePast = true;
    expect(render(imported()).querySelector('app-race-result')).toBeNull();
  });

  it('shows the mini map with Google Maps link only when circuit or race coordinates exist', () => {
    expect(render(imported()).querySelector('app-race-map .race-map')).toBeNull();

    const withCircuit = render(imported({ circuit: interlagos }));
    const link = withCircuit.querySelector('app-race-map .race-map a') as HTMLAnchorElement | null;
    expect(link?.href).toContain('google.com/maps/search/?api=1&query=-23.7036,-46.6997');
  });

  describe('hero banner', () => {
    const suzuka = {
      photoUrl: 'https://upload.wikimedia.org/suzuka.jpg', photoCredit: 'Autor', photoLicense: 'CC BY-SA 4.0',
    } as RaceEvent['circuit'];
    const heroPhoto = (page: HTMLElement) => page.querySelector<HTMLImageElement>('.hero .hero-photo');

    it('shows the circuit photo', () => {
      expect(heroPhoto(render(imported({ circuit: suzuka })))?.getAttribute('src')).toBe(suzuka!.photoUrl!);
    });

    it('has no image when the circuit has no photo', () => {
      expect(heroPhoto(render(imported({ circuit: { ...suzuka, photoUrl: null } as RaceEvent['circuit'] })))).toBeNull();
    });

    it('has no image when the race has no circuit', () => {
      expect(heroPhoto(render(imported()))).toBeNull();
    });

    it('drops the photo when it fails to load', () => {
      const page = render(imported({ circuit: suzuka }));
      heroPhoto(page)!.dispatchEvent(new Event('error'));
      fixture.detectChanges();
      expect(heroPhoto(page)).toBeNull();
    });
  });
});
