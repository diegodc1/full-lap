import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Circuit } from '../../models/circuit.model';
import { RaceWeekEventRes } from '../../models/event.model';
import { CircuitComponent, upcomingRaceOf } from './circuit.component';

const API = `${environment.apiUrl}/circuits`;

const CIRCUIT: Circuit = {
  id: 'c1',
  name: 'Interlagos',
  slug: 'interlagos',
  description: 'Autódromo José Carlos Pace',
  length: 4.309,
  yearInauguration: 1940,
  qtdCurves: 15,
  country: 'Brasil',
  city: 'São Paulo',
  pathImage: '/circuits/interlagos.png',
  latitude: -23.7036,
  longitude: -46.6997,
  photoUrl: 'https://cdn.example.com/photo.webp',
  photoCredit: 'Jane Doe',
  photoLicense: 'CC BY-SA 4.0',
  photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:Interlagos.jpg',
};

const race = (over: Partial<RaceWeekEventRes> = {}): RaceWeekEventRes => ({
  id: 'e1',
  name: 'GP de São Paulo',
  slug: 'gp-sao-paulo-2027',
  dateInitial: '2027-11-05',
  dateFinal: '2027-11-07',
  country: 'Brasil',
  countryFlagCode: 'br',
  circuitName: 'Interlagos',
  circuitDescription: 'Autódromo José Carlos Pace',
  category: { name: 'Fórmula 1', categoryShort: 'f1' },
  sessions: [{ sessionType: 'RACE', datetime: '2027-11-07T14:00:00' }],
  ...over,
} as unknown as RaceWeekEventRes);

describe('CircuitComponent', () => {
  let fixture: ComponentFixture<CircuitComponent>;
  let http: HttpTestingController;
  const el = (): HTMLElement => fixture.nativeElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CircuitComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ slug: 'interlagos' })) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CircuitComponent);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const answer = (circuit: Circuit | null, races: RaceWeekEventRes[] = [], status = 200) => {
    const req = http.expectOne(`${API}/slug/interlagos`);
    if (status === 200) {
      req.flush(circuit);
      http.expectOne(r => r.url === `${API}/c1/events/upcoming` && r.params.get('limit') === '5').flush(races);
    } else {
      req.flush('', { status, statusText: 'x' });
    }
    fixture.detectChanges();
  };

  it('shows a skeleton while loading', () => {
    expect(el().querySelector('.fl-skeleton')).not.toBeNull();
    answer(CIRCUIT);
  });

  it('shows the photo with its credit, the place and a map link', () => {
    answer(CIRCUIT);
    expect(el().querySelector('h1')?.textContent).toBe('Autódromo José Carlos Pace');
    expect(el().querySelector('.hero-photo')?.getAttribute('src')).toBe(CIRCUIT.photoUrl!);
    expect(el().querySelector('.cover figcaption')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Foto: Jane Doe · CC BY-SA 4.0');
    expect(el().querySelector('.place')?.textContent).toContain('São Paulo, Brasil');
    const map = el().querySelector<HTMLAnchorElement>('.map-link');
    expect(map?.href).toBe('https://www.openstreetmap.org/?mlat=-23.7036&mlon=-46.6997#map=14/-23.7036/-46.6997');
    expect(map?.rel).toBe('noopener');
    expect(map?.target).toBe('_blank');
    expect(el().querySelector('app-circuit-panel .circuit-name')).toBeNull();
    expect(el().querySelector('app-circuit-panel .track img')).not.toBeNull();
  });

  it('sets the title and description for search engines', () => {
    answer(CIRCUIT);
    expect(TestBed.inject(Title).getTitle()).toBe('Autódromo José Carlos Pace, São Paulo, Brasil: traçado, recorde e próximas corridas | FullLap');
    expect(TestBed.inject(Meta).getTag('name="description"')?.content)
      .toBe('Autódromo José Carlos Pace, São Paulo, Brasil: 4,309 km, 15 curvas, inaugurado em 1940. Veja o traçado, o recorde da volta, os últimos vencedores e as próximas corridas no circuito.');
  });

  it('keeps no hole when the circuit only has a name', () => {
    answer({ id: 'c1', name: 'Interlagos', slug: 'interlagos' } as Circuit);
    expect(el().querySelector('h1')?.textContent).toBe('Interlagos');
    expect(el().querySelector('.hero-photo')).toBeNull();
    expect(el().querySelector('figcaption')).toBeNull();
    expect(el().querySelector('.hero-tags')).toBeNull();
    expect(el().querySelector('app-circuit-panel .panel')).toBeNull();
    expect(el().querySelector('app-circuit-results .no-data')).not.toBeNull();
    expect(el().querySelector('.races')).toBeNull();
  });

  it('drops the photo when it fails to load', () => {
    answer(CIRCUIT);
    el().querySelector('.hero-photo')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el().querySelector('.hero-photo')).toBeNull();
    expect(el().querySelector('.cover figcaption')).toBeNull();
  });

  it('loads a stored photo resized and first, as it is the largest thing on the page', () => {
    const stored = 'https://jenjqjjctlnbtekaehvz.supabase.co/storage/v1/object/public/category-images/circuits/photos/p.jpg';
    answer({ ...CIRCUIT, photoUrl: stored });
    const img = el().querySelector<HTMLImageElement>('.hero-photo')!;
    expect(img.getAttribute('src')).toContain('/_vercel/image?url=');
    expect(img.getAttribute('srcset')).toContain('1280w');
    expect(img.getAttribute('fetchpriority')).toBe('high');
    expect(img.getAttribute('loading')).toBeNull();
  });

  it('lists the upcoming races with date, category colour and a link to each one', () => {
    const f1 = { name: 'Fórmula 1', categoryShort: 'f1', color: '#E10600' };
    answer(CIRCUIT, [race({ category: f1 } as Partial<RaceWeekEventRes>), race({ id: 'e2', slug: null as unknown as string })]);
    const cards = el().querySelectorAll<HTMLAnchorElement>('.races .race-grid a.race-card');
    expect(el().querySelector('.races h2')?.textContent).toContain('Próximas corridas');
    expect(cards.length).toBe(1);
    expect(cards[0].getAttribute('href')).toBe('/race/gp-sao-paulo-2027');
    expect(cards[0].textContent).toContain('GP de São Paulo');
    expect(cards[0].textContent).toContain('Fórmula 1');
    expect(cards[0].querySelector('.tags')?.textContent).toMatch(/07 \S+/);
    expect(cards[0].style.getPropertyValue('--category-color')).toBe('#E10600');
  });

  it('hides the upcoming races when there are none or they fail', () => {
    answer(CIRCUIT, []);
    expect(el().querySelector('.races')).toBeNull();
  });

  it('shows each curiosity with its https source and the recent winners by category, newest first', () => {
    answer({
      ...CIRCUIT,
      curiosities: [
        { text: 'Recebe a F1 desde 1973.', sourceUrl: 'https://pt.wikipedia.org/wiki/Interlagos' },
        { text: 'Link inseguro.', sourceUrl: 'javascript:alert(1)' },
      ],
      recentWinners: [
        { year: 2023, category: 'Fórmula 1', driver: 'Max Verstappen' },
        { year: 2024, category: 'Fórmula 1', driver: 'Max Verstappen' },
      ],
    });
    const items = el().querySelectorAll('.curiosities li');
    expect(items.length).toBe(1);
    const source = items[0].querySelector<HTMLAnchorElement>('a.source')!;
    expect(items[0].textContent).toContain('Recebe a F1 desde 1973.');
    expect(source.href).toBe('https://pt.wikipedia.org/wiki/Interlagos');
    expect(source.textContent).toContain('Fonte: pt.wikipedia.org');
    expect(source.rel).toBe('noopener noreferrer');
    expect(el().querySelector('app-circuit-results [role="tab"]')?.textContent?.trim()).toBe('Fórmula 1');
    const years = [...el().querySelectorAll('app-circuit-results .winners tbody .year')].map(td => td.textContent);
    expect(years).toEqual(['2024', '2023']);
    expect(el().querySelector('.winners tbody')?.textContent).toContain('Max Verstappen');
  });

  it('keeps the records and winners card beside the layout with a short note when the API sends none', () => {
    answer({ ...CIRCUIT, curiosities: [], recentWinners: undefined });
    const columns = el().querySelector('.columns')!;
    expect(columns.lastElementChild?.tagName).toBe('APP-CIRCUIT-RESULTS');
    expect(columns.querySelector('app-circuit-results .no-data')?.textContent).toContain('Ainda não temos recorde');
    expect(el().querySelector('.curiosities')).toBeNull();
    expect(el().querySelector('.winners')).toBeNull();
    expect(el().querySelector('.extra')).toBeNull();
  });

  it('puts the layout on the left and the records and winners per category on the right', () => {
    answer({
      ...CIRCUIT,
      lapRecordTime: '1:10.540', lapRecordCategory: 'Fórmula 1',
      lapRecords: [{ category: 'Stock Car', time: '1:19.002' }, { category: 'Fórmula 1', categoryShort: 'F1', time: '1:10.540' }],
    });
    const columns = el().querySelector('.columns')!;
    expect(columns.querySelector('section')?.getAttribute('aria-labelledby')).toContain('circuit-panel');
    expect(columns.lastElementChild?.tagName).toBe('APP-CIRCUIT-RESULTS');
    const tabs = [...columns.querySelectorAll('[role="tab"]')].map(t => t.textContent?.trim());
    expect(tabs).toEqual(['Fórmula 1', 'Stock Car']);
    expect(el().querySelector('app-circuit-panel app-lap-record')).toBeNull();
  });

  it('shows a friendly page when the circuit does not exist', () => {
    answer(null, [], 404);
    expect(el().querySelector('.fl-empty')?.textContent).toContain('Circuito não encontrado');
    expect(el().querySelector('.fl-empty a')?.getAttribute('href')).toBe('/calendar');
    expect(TestBed.inject(Title).getTitle()).toBe('Página não encontrada | FullLap');
    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe('noindex');
  });

  it('tells apart a server error from a missing circuit', () => {
    answer(null, [], 500);
    expect(el().querySelector('.fl-empty')?.textContent).toContain('Não foi possível carregar o circuito');
  });
});

describe('upcomingRaceOf', () => {
  it('dates a race by its main session, with the time', () => {
    const r = upcomingRaceOf(race())!;
    expect([r.day, r.time]).toEqual(['07', '14:00']);
  });

  it('falls back to the first day without a race session, and shows no time', () => {
    const r = upcomingRaceOf(race({ sessions: [] }))!;
    expect([r.day, r.time]).toEqual(['05', '']);
  });

  it('skips a race it cannot link to', () => {
    expect(upcomingRaceOf(race({ slug: '' }))).toBeNull();
  });
});
