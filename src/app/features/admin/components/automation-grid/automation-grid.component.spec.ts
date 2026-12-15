import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MessageService } from 'primeng/api';
import { environment } from '../../../../../environments/environment';
import { JOBS, ROWS } from '../../testing/automations';
import { AutomationGridComponent } from './automation-grid.component';

describe('AutomationGridComponent', () => {
  let backend: HttpTestingController;
  let messages: MessageService;
  const url = (path: string) => `${environment.apiUrl}/admin/automations${path}`;

  const render = () => {
    const fixture = TestBed.createComponent(AutomationGridComponent);
    fixture.componentRef.setInput('jobs', JOBS);
    fixture.componentRef.setInput('rows', ROWS);
    fixture.detectChanges();
    return fixture;
  };
  const enabledOf = (grid: AutomationGridComponent, category: string, job: string) =>
    grid.rows().find(r => r.category === category)!.functions.find(f => f.job === job)!.enabled;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AutomationGridComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), MessageService],
    });
    backend = TestBed.inject(HttpTestingController);
    messages = TestBed.inject(MessageService);
    spyOn(messages, 'add');
  });

  afterEach(() => backend.verify());

  it('shows one column per job that works by category', () => {
    const el: HTMLElement = render().nativeElement;
    const heads = Array.from(el.querySelectorAll('thead th')).map(th => th.textContent!.trim());
    expect(heads[0]).toBe('Categoria');
    expect(heads.length).toBe(3);
    expect(heads[1]).toContain('Calendário');
    expect(heads[2]).toContain('Classificação');
  });

  it('warns about a job turned off on the server', () => {
    const el: HTMLElement = render().nativeElement;
    const offJob = Array.from(el.querySelectorAll('.job')).find(j => j.textContent!.includes('Calendário'))!;
    expect(offJob.textContent).toContain('Desligada no servidor');
    expect(el.querySelector('thead th.off')!.textContent).toContain('Desligada no servidor');
  });

  it('shows a dash where the category does not support the job, and the source and last status otherwise', () => {
    const el: HTMLElement = render().nativeElement;
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[1].querySelectorAll('td')[1].textContent!.trim()).toBe('—');
    const f1Standings = rows[0].querySelectorAll('td')[1];
    expect(f1Standings.textContent).toContain('Site oficial da F1');
    expect(f1Standings.textContent).toContain('Erro');
    expect(rows[0].querySelectorAll('td')[0].textContent).toContain('Nunca rodou');
  });

  it('switches a cell off and keeps it off when the API accepts', () => {
    const grid = render().componentInstance;
    grid.toggle(ROWS[0], 'STANDINGS', false);
    expect(enabledOf(grid, 'FORMULA1', 'STANDINGS')).toBeFalse();
    expect(grid.isSaving('STANDINGS', 'FORMULA1')).toBeTrue();

    const req = backend.expectOne(url('/categories/FORMULA1/STANDINGS'));
    expect(req.request.body).toEqual({ enabled: false });
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(enabledOf(grid, 'FORMULA1', 'STANDINGS')).toBeFalse();
    expect(grid.isSaving('STANDINGS', 'FORMULA1')).toBeFalse();
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'success', summary: 'Desligada' }));
  });

  it('undoes the switch when the API refuses', () => {
    const grid = render().componentInstance;
    grid.toggle(ROWS[1], 'CALENDAR_IMPORT', true);
    expect(enabledOf(grid, 'STOCK_CAR', 'CALENDAR_IMPORT')).toBeTrue();

    backend.expectOne(url('/categories/STOCK_CAR/CALENDAR_IMPORT')).flush(null, { status: 400, statusText: 'Bad Request' });

    expect(enabledOf(grid, 'STOCK_CAR', 'CALENDAR_IMPORT')).toBeFalse();
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error', summary: 'Mudança desfeita' }));
  });

  it('runs a job for one category', () => {
    const grid = render().componentInstance;
    grid.runNow('STANDINGS', 'FORMULA1');
    expect(grid.isRunning('STANDINGS', 'FORMULA1')).toBeTrue();
    const req = backend.expectOne(url('/run'));
    expect(req.request.body).toEqual({ job: 'STANDINGS', category: 'FORMULA1' });
    req.flush({ runId: 'x' }, { status: 202, statusText: 'Accepted' });
    expect(grid.isRunning('STANDINGS', 'FORMULA1')).toBeFalse();
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ summary: 'Execução iniciada' }));
  });

  it('says the job is already running on 409', () => {
    const grid = render().componentInstance;
    grid.runNow('CIRCUIT_INFO');
    backend.expectOne(url('/run')).flush(null, { status: 409, statusText: 'Conflict' });
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({
      severity: 'warn', summary: 'Já está rodando', detail: 'Essa automação já está rodando. Espere ela terminar.',
    }));
  });

  it('runs a whole job from its card', () => {
    const fixture = render();
    const card = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.job'))
      .find(j => j.textContent!.includes('Circuitos'))!;
    (card.querySelector('button.run') as HTMLButtonElement).click();
    expect(backend.expectOne(url('/run')).request.body).toEqual({ job: 'CIRCUIT_INFO' });
  });
});
