import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { environment } from '../../../environments/environment';
import { Circuit } from '../../models/circuit.model';
import { CircuitListComponent, listableCircuits } from './circuit-list.component';

const API = `${environment.apiUrl}/circuits`;

const circuit = (name: string, city: string, country: string, slug: string | null = name.toLowerCase()): Circuit =>
  ({ name, description: '', slug, city, country, length: 1, yearInauguration: 2000, qtdCurves: 10, pathImage: '' });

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

  const answer = (body: Circuit[] | null, status = 200) => {
    const req = http.expectOne(API);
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

  it('sets the title and description for search engines', () => {
    answer(CIRCUITS);
    expect(TestBed.inject(Title).getTitle()).toBe('Circuitos | FullLap');
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toContain('Busque por nome, cidade ou país');
  });

  it('offers to try again when the API fails', () => {
    answer(null, 500);
    expect(el().querySelector('.fl-empty')?.textContent).toContain('Não foi possível carregar os circuitos');
    el().querySelector<HTMLButtonElement>('.fl-empty button')!.click();
    answer(CIRCUITS);
    expect(names().length).toBe(3);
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
