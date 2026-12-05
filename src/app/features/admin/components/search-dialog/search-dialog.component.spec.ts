import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { ImportCategory, ImportRun } from '../../models/import.model';
import { AdminImportService } from '../../services/admin-import.service';
import { SearchDialogComponent } from './search-dialog.component';

const CATEGORIES: ImportCategory[] = [
  {
    category: 'FORMULA1',
    name: 'Formula 1',
    source: 'sportstimes',
    sources: ['sportstimes'],
    searchable: true,
    ai: { enabled: false, referenceUrls: [], lastSearchAt: null, availableAt: null },
  },
  {
    category: 'STOCK_CAR',
    name: 'Stock Car',
    source: 'gemini',
    sources: ['gemini'],
    searchable: true,
    ai: {
      enabled: true,
      referenceUrls: ['https://www.velocigroup.com.br/calendario'],
      lastSearchAt: '2026-12-01T15:00:00Z',
      availableAt: '2099-01-15T15:00:00Z',
    },
  },
  {
    category: 'COPA_TRUCK',
    name: 'Copa Truck',
    source: 'gemini',
    sources: ['gemini'],
    searchable: true,
    ai: { enabled: true, referenceUrls: [], lastSearchAt: null, availableAt: null },
  },
];

const RUN_RESULT: ImportRun = {
  id: 'run-1',
  source: 'sportstimes,gemini',
  status: 'SUCCESS',
  startedAt: '2026-12-05T18:00:00Z',
  finishedAt: '2026-12-05T18:01:00Z',
  proposalsCreated: 4,
  error: null,
  warnings: [
    {
      category: 'FORMULA1',
      source: 'sportstimes',
      message: 'Fórmula 1 2027: nenhum calendário publicado encontrado',
    },
  ],
  notes: [
    'COPA_TRUCK (2026): 4 eventos válidos em 1 fontes (1200 in / 2100 out tokens, US$ 0.0021)',
    'COPA_TRUCK (2026): 1 eventos descartados na validação',
    'STOCK_CAR: busca por IA bloqueada até 2099-01-15T12:00:00Z',
  ].join('\n'),
  categories: ['COPA_TRUCK'],
};

describe('SearchDialogComponent', () => {
  let fixture: ComponentFixture<SearchDialogComponent>;
  let component: SearchDialogComponent;
  let api: jasmine.SpyObj<AdminImportService>;

  beforeEach(async () => {
    api = jasmine.createSpyObj<AdminImportService>('AdminImportService', ['categories', 'run']);
    api.categories.and.returnValue(of(CATEGORIES));
    api.run.and.returnValue(of(RUN_RESULT));

    await TestBed.configureTestingModule({
      imports: [SearchDialogComponent],
      providers: [provideNoopAnimations(), { provide: AdminImportService, useValue: api }],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchDialogComponent);
    component = fixture.componentInstance;
    component.open();
    fixture.detectChanges();
  });

  it('defaults season year to current year in the select list (2020..year+2) and selects both sources', () => {
    const currentYear = new Date().getFullYear();
    expect(component.selectedYear()).toBe(currentYear);
    expect([...component.selectedSources()]).toEqual(['sportstimes', 'gemini']);

    const select = fixture.nativeElement.querySelector('#season-year') as HTMLSelectElement | null;
    expect(select).not.toBeNull();
    const values = Array.from(select!.options).map(o => o.textContent?.trim());
    expect(values[0]).toBe('2020');
    expect(values[values.length - 1]).toBe(String(currentYear + 2));
  });

  it('keeps locked Gemini category selectable with notice and disables only when no checked source is available', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Já buscada no Gemini em 01/12 (libera 15/01)');
    expect(component.selectable(CATEGORIES[1])).toBeTrue();

    const lockedCheckbox = fixture.nativeElement.querySelector('#cat-STOCK_CAR') as HTMLInputElement | null;
    expect(lockedCheckbox?.disabled).toBeFalse();

    component.toggleSource('sportstimes');
    fixture.detectChanges();

    expect(component.selectable(CATEGORIES[0])).toBeFalse();
    expect(component.selectable(CATEGORIES[2])).toBeTrue();
    const unavailableCheckbox = fixture.nativeElement.querySelector('#cat-FORMULA1') as HTMLInputElement | null;
    expect(unavailableCheckbox?.disabled).toBeTrue();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Gemini indisponível para esta categoria');
  });

  it('asks confirmation before extra search on locked category and re-sends with force=true', () => {
    component.toggle('STOCK_CAR');
    component.pickYear(2027);
    component.search();
    fixture.detectChanges();

    expect(api.run).not.toHaveBeenCalled();
    const promptText = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(promptText).toContain('1 categoria já foi buscada este mês. Fazer busca extra?');
    expect(promptText).toContain('Stock Car');

    component.confirmExtraSearch();
    fixture.detectChanges();

    expect(api.run).toHaveBeenCalledWith(['STOCK_CAR'], 2027, ['sportstimes', 'gemini'], true);
    const resultText = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(resultText).toContain('Aviso da busca');
    expect(resultText).toContain('Fórmula 1 2027: nenhum calendário publicado encontrado');
    expect(resultText).toContain('Observações da rodada');
  });

  it('opens extra-search confirmation when backend returns 409 with locked categories and resends with force=true', () => {
    api.run.and.returnValues(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: [{ category: 'COPA_TRUCK', lastSearchAt: '2026-12-02T15:00:00Z', availableAt: '2027-01-01T15:00:00Z' }],
      })),
      of(RUN_RESULT),
    );

    component.toggle('COPA_TRUCK');
    component.search();
    fixture.detectChanges();

    expect(api.run).toHaveBeenCalledWith(['COPA_TRUCK'], new Date().getFullYear(), ['sportstimes', 'gemini'], false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      '1 categoria já foi buscada este mês. Fazer busca extra?',
    );

    component.confirmExtraSearch();
    fixture.detectChanges();

    expect(api.run).toHaveBeenCalledWith(['COPA_TRUCK'], new Date().getFullYear(), ['sportstimes', 'gemini'], true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Observações da rodada');
  });

  it('shows conflict error when 409 is an already-running import without locked categories', () => {
    api.run.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { message: 'An import is already running' } })));

    component.toggle('COPA_TRUCK');
    component.search();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Já existe uma busca em andamento');
  });
});
