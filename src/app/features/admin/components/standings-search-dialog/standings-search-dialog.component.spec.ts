import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject, throwError } from 'rxjs';
import { StandingsReader, StandingsRunResult } from '../../models/standings.model';
import { AdminStandingsService } from '../../services/admin-standings.service';
import { StandingsSearchDialogComponent } from './standings-search-dialog.component';

const reader = (category: string, over: Partial<StandingsReader> = {}): StandingsReader =>
  ({ category, source: category.toLowerCase(), kinds: ['DRIVERS'], url: null, sourceName: category, sourceUrl: null, ...over });

const READERS: StandingsReader[] = [
  reader('FORMULA1', { status: 'OFFICIAL', sourceName: 'Formula 1' }),
  reader('STOCK_CAR', { status: 'SECONDARY', sourceName: 'Wikipedia' }),
  reader('FORMULA_MERCOSUL', { status: 'NONE', source: null, sourceName: null, reason: 'Nenhuma fonte publica a tabela' }),
];

const result = (over: Partial<StandingsRunResult> = {}): StandingsRunResult =>
  ({ proposalsCreated: 1, unchanged: 0, alreadyPending: 0, alreadyRejected: 0, warnings: [], ...over });

describe('StandingsSearchDialogComponent', () => {
  let api: jasmine.SpyObj<AdminStandingsService>;
  let fixture: ComponentFixture<StandingsSearchDialogComponent>;
  let dialog: StandingsSearchDialogComponent;

  const page = () => document.body;
  const openDialog = () => {
    dialog.open();
    fixture.detectChanges();
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<AdminStandingsService>('AdminStandingsService', ['readers', 'run']);
    api.readers.and.returnValue(of(READERS));
    TestBed.configureTestingModule({
      imports: [StandingsSearchDialogComponent],
      providers: [provideNoopAnimations(), { provide: AdminStandingsService, useValue: api }],
    });
    fixture = TestBed.createComponent(StandingsSearchDialogComponent);
    dialog = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('lists each category with its source status and disables the ones without a source', () => {
    openDialog();
    const text = page().textContent ?? '';
    expect(text).toContain('Fonte oficial');
    expect(text).toContain('Fonte secundária');
    expect(text).toContain('Sem fonte');
    expect(text).toContain('Nenhuma fonte publica a tabela');
    expect(page().querySelector<HTMLInputElement>('#standings-FORMULA_MERCOSUL')?.disabled).toBeTrue();
  });

  it('starts with every readable category picked and toggles them all', () => {
    openDialog();
    expect([...dialog.chosen()].sort()).toEqual(['FORMULA1', 'STOCK_CAR']);
    expect(dialog.allChosen()).toBeTrue();
    dialog.toggleAll();
    expect(dialog.chosen().size).toBe(0);
    dialog.toggleAll();
    expect(dialog.chosen().size).toBe(2);
  });

  it('never picks a category without a source', () => {
    openDialog();
    dialog.toggle('FORMULA_MERCOSUL');
    expect(dialog.chosen().has('FORMULA_MERCOSUL')).toBeFalse();
  });

  it('keeps the admin choice when the list is loaded again', () => {
    openDialog();
    dialog.toggle('STOCK_CAR');
    dialog.newSearch();
    expect([...dialog.chosen()]).toEqual(['FORMULA1']);
  });

  it('reads one category at a time with the chosen season and shows the progress', () => {
    const f1 = new Subject<StandingsRunResult>();
    api.run.and.returnValues(f1, of(result({ proposalsCreated: 0, unchanged: 2, warnings: ['Stock Car 2025: tabela vazia'] })));
    openDialog();
    dialog.pickYear(2025);
    dialog.start();
    fixture.detectChanges();

    expect(api.run).toHaveBeenCalledOnceWith({ categories: ['FORMULA1'], year: 2025 });
    expect(dialog.running()).toBeTrue();
    expect(page().textContent).toContain('0 de 2');

    f1.next(result());
    f1.complete();
    fixture.detectChanges();

    expect(api.run).toHaveBeenCalledWith({ categories: ['STOCK_CAR'], year: 2025 });
    expect(dialog.running()).toBeFalse();
    expect(dialog.percent()).toBe(100);
    expect(page().textContent).toContain('1 proposta nova.');
    expect(page().textContent).toContain('Stock Car 2025: tabela vazia');
  });

  it('omits the year for the current season', () => {
    api.run.and.returnValue(of(result()));
    openDialog();
    dialog.toggle('STOCK_CAR');
    dialog.start();
    expect(api.run).toHaveBeenCalledOnceWith({ categories: ['FORMULA1'] });
  });

  it('keeps going after a category fails and reports the whole search once', () => {
    const finished = jasmine.createSpy('finished');
    dialog.finished.subscribe(finished);
    api.run.and.returnValues(throwError(() => new HttpErrorResponse({ status: 500 })), of(result({ warnings: ['aviso'] })));
    openDialog();
    dialog.start();
    fixture.detectChanges();

    expect(dialog.runs().map(r => r.state)).toEqual(['failed', 'done']);
    expect(page().textContent).toContain('A busca falhou. Tente de novo.');
    expect(finished).toHaveBeenCalledOnceWith(jasmine.objectContaining({
      proposalsCreated: 1,
      warnings: ['Fórmula 1: A busca falhou. Tente de novo.', 'aviso'],
    }));
  });

  it('says why a category failed, with the same messages as the calendar search', () => {
    api.run.and.returnValues(
      throwError(() => new HttpErrorResponse({ status: 409 })),
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );
    openDialog();
    dialog.start();
    fixture.detectChanges();

    expect(dialog.runs().map(r => r.error)).toEqual([
      'Já existe uma busca em andamento. Espere ela terminar.',
      'Sem conexão com a API.',
    ]);
  });

  it('stops reading the next categories when the page is left', () => {
    const finished = jasmine.createSpy('finished');
    dialog.finished.subscribe(finished);
    const f1 = new Subject<StandingsRunResult>();
    api.run.and.returnValue(f1);
    openDialog();
    dialog.start();

    fixture.destroy();
    f1.next(result());
    f1.complete();

    expect(api.run).toHaveBeenCalledTimes(1);
    expect(f1.observed).toBeFalse();
    expect(finished).not.toHaveBeenCalled();
  });

  it('offers a retry when the categories cannot be loaded', () => {
    api.readers.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    openDialog();
    expect(page().textContent).toContain('Não foi possível carregar as categorias');
    api.readers.and.returnValue(of(READERS));
    dialog.newSearch();
    expect(dialog.options().length).toBe(3);
  });
});
