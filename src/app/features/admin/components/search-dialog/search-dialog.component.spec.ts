import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { ImportCategory, ImportRun } from '../../models/import.model';
import { AdminImportService } from '../../services/admin-import.service';
import { SearchDialogComponent } from './search-dialog.component';

const CATEGORIES: ImportCategory[] = [
  {
    category: 'FORMULA1',
    name: 'Formula 1',
    source: 'sportstimes',
    sources: ['sportstimes', 'gemini'],
    searchable: true,
    ai: { enabled: true, referenceUrls: [], lastSearchAt: null, availableAt: null },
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
      lastSearchAt: '2026-12-01T12:00:00Z',
      availableAt: '2099-01-15T12:00:00Z',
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
  categories: ['FORMULA1', 'COPA_TRUCK'],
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

  it('shows category sources, displays unlock date and disables locked Gemini-only category', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sportstimes');
    expect(text).toContain('Gemini (IA)');
    expect(text).toContain('Gemini libera em');

    expect(component.selectable(CATEGORIES[0])).toBeTrue();
    expect(component.selectable(CATEGORIES[1])).toBeFalse();
    expect(component.selectable(CATEGORIES[2])).toBeTrue();

    const lockedCheckbox = fixture.nativeElement.querySelector('#cat-STOCK_CAR') as HTMLInputElement | null;
    expect(lockedCheckbox?.disabled).toBeTrue();
  });

  it('prunes ineligible categories when source selection changes and sends year + sources', () => {
    component.toggleAll();
    expect([...component.chosen()]).toEqual(['FORMULA1', 'COPA_TRUCK']);

    component.toggleSource('gemini');
    expect([...component.chosen()]).toEqual(['FORMULA1']);

    component.pickYear(2027);
    component.search();
    fixture.detectChanges();

    expect(api.run).toHaveBeenCalledWith(['FORMULA1'], 2027, ['sportstimes']);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Aviso da busca');
    expect(text).toContain('Fórmula 1 2027: nenhum calendário publicado encontrado');
    expect(text).toContain('Observações da rodada');
    expect(text).toContain('1200 in / 2100 out tokens');
    expect(text).toContain('descartados na validação');
    expect(text).toContain('bloqueada até');
  });
});
