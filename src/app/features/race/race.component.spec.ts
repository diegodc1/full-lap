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
    expect(empty?.textContent).toContain('Programação ainda não divulgada');
  });

  it('shows the result right below the date and place card once the race is over', () => {
    const result = { winner: { position: 1, driver: 'Lando Norris', team: 'McLaren' } };
    component.isRacePast = true;
    const page = render(imported({ result }));

    const card = page.querySelector('.facts + app-race-result');
    expect(card?.querySelector('.winner-name')?.textContent).toBe('Lando Norris');
  });

  it('shows no result card before the race or when there is no result', () => {
    component.isRacePast = false;
    expect(render(imported({ result: { winner: { position: 1, driver: 'X' } } })).querySelector('app-race-result')).toBeNull();
    component.isRacePast = true;
    expect(render(imported()).querySelector('app-race-result')).toBeNull();
  });

  it('shows the mini map with Google Maps link only when circuit or race coordinates exist', () => {
    expect(render(imported()).querySelector('app-race-map .race-map')).toBeNull();

    const withCircuit = render(imported({
      circuit: { name: 'Interlagos', city: 'São Paulo', country: 'Brasil', latitude: -23.7036, longitude: -46.6997 } as RaceEvent['circuit'],
    }));
    const link = withCircuit.querySelector('app-race-map .race-map a') as HTMLAnchorElement | null;
    expect(link?.href).toContain('google.com/maps/search/?api=1&query=-23.7036,-46.6997');
  });
});
