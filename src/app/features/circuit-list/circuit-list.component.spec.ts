import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { CircuitSummary } from '../../models/circuit.model';
import { CIRCUITS_PER_PART, CircuitListComponent, listableCircuits } from './circuit-list.component';

const API = `${environment.apiUrl}/circuits`;

const circuit = (name: string, city: string, country: string, slug: string | null = name.toLowerCase()): CircuitSummary =>
  ({ name, description: '', slug, city, country, pathImage: '' });

const CIRCUITS = [
  circuit('Monza', 'Monza', 'Itália'),
  circuit('Interlagos', 'São Paulo', 'Brasil'),
  circuit('Sem página', 'X', 'Y', null),
  circuit('Goiânia', 'Goiânia', 'Brasil'),
];

describe('CircuitListComponent', () => {
  let fixture: ComponentFixture<CircuitListComponent>;
  let http: HttpTestingController;
  const el = (): HTMLElement => fixture.nativeElement;
  const names = () => Array.from(el().querySelectorAll('app-circuit-card .name')).map(n => n.textContent?.trim());
  const search = (text: string) => {
    const input = el().querySelector<HTMLInputElement>('app-search-field input')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CircuitListComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CircuitListComponent);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const answer = (body: CircuitSummary[] | null, status = 200) => {
    const req = http.expectOne(`${API}?view=summary`);
    status === 200 ? req.flush(body) : req.flush('', { status, statusText: 'x' });
    fixture.detectChanges();
  };

  it('lists the circuits with a page, in alphabetical order', () => {
    expect(el().querySelector('.fl-skeleton')).not.toBeNull();
    answer(CIRCUITS);
    expect(names()).toEqual(['Goiânia', 'Interlagos', 'Monza']);
    expect(el().querySelector('.count')?.textContent?.trim()).toBe('3 de 3 circuitos');
  });

  it('searches by name, city and country without accents or case', () => {
    answer(CIRCUITS);
    search('GOIANIA');
    expect(names()).toEqual(['Goiânia']);
    search('sao paulo');
    expect(names()).toEqual(['Interlagos']);
    search('italia');
    expect(names()).toEqual(['Monza']);
    search('brasil');
    expect(names()).toEqual(['Goiânia', 'Interlagos']);
  });

  it('says when nothing matches, with no empty grid', () => {
    answer(CIRCUITS);
    search('Spa');
    expect(el().querySelector('.count')?.textContent?.trim()).toBe('Nenhum circuito encontrado para "Spa"');
    expect(el().querySelector('.grid')).toBeNull();
  });

  it('offers to try again when the API fails', () => {
    answer(null, 500);
    expect(el().querySelector('.fl-empty')?.textContent).toContain('Não foi possível carregar os circuitos');
    el().querySelector<HTMLButtonElement>('.fl-empty button')!.click();
    answer(CIRCUITS);
    expect(names().length).toBe(3);
  });

  describe('with more circuits than one part', () => {
    const many = Array.from({ length: CIRCUITS_PER_PART + 6 }, (_, i) =>
      circuit(`Circuito ${String(i + 1).padStart(2, '0')}`, 'Cidade', 'País'));
    const moreButton = () => el().querySelector<HTMLButtonElement>('button.more');

    beforeEach(() => answer(many));

    it('draws only the first part and counts the whole list', () => {
      expect(names().length).toBe(CIRCUITS_PER_PART);
      expect(el().querySelector('.count')?.textContent?.trim()).toBe(`${many.length} de ${many.length} circuitos`);
      expect(moreButton()?.textContent?.trim()).toBe('Mostrar mais circuitos');
    });

    it('draws the rest on demand and then hides the button', () => {
      moreButton()!.click();
      fixture.detectChanges();
      expect(names().length).toBe(many.length);
      expect(moreButton()).toBeNull();
    });

    it('searches the whole list, not only the drawn part', () => {
      const last = `Circuito ${many.length}`;
      search(last);
      expect(names()).toEqual([last]);
      expect(moreButton()).toBeNull();
    });

    it('starts again from the first part after a new search', () => {
      moreButton()!.click();
      fixture.detectChanges();
      search('circuito');
      expect(names().length).toBe(CIRCUITS_PER_PART);
    });
  });

  it('shows a message and no search when there are no circuits', () => {
    answer([]);
    expect(el().querySelector('app-search-field')).toBeNull();
    expect(el().querySelector('.fl-empty')?.textContent).toContain('Nenhum circuito disponível');
  });
});

describe('listableCircuits', () => {
  it('drops circuits without a slug', () => {
    expect(listableCircuits([circuit('A', 'x', 'y', ' ')])).toEqual([]);
  });
});
