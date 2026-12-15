import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../../environments/environment';
import { JOBS, page, RUN } from '../../testing/automations';
import { AutomationRunsComponent } from './automation-runs.component';

describe('AutomationRunsComponent', () => {
  let backend: HttpTestingController;
  const runsUrl = `${environment.apiUrl}/admin/automations/runs`;
  const nextRequest = () => backend.expectOne(r => r.url === runsUrl);

  const render = () => {
    const fixture = TestBed.createComponent(AutomationRunsComponent);
    fixture.componentRef.setInput('jobs', JOBS);
    fixture.componentRef.setInput('categories', [{ value: 'FORMULA1', label: 'Fórmula 1' }]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AutomationRunsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations()],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('lists the runs with the job label, trigger and status', () => {
    const fixture = render();
    nextRequest().flush(page([RUN]));
    fixture.detectChanges();
    const cells = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tbody td')).map(td => td.textContent!.trim());
    expect(cells).toEqual(['14/12/2026, 10:00', 'Classificação', 'Fórmula 1', 'Agendado', 'Erro', 'Falhou ao ler']);
  });

  it('goes back to the first page when a filter changes', () => {
    const runs = render().componentInstance;
    nextRequest().flush(page([RUN], 3));
    runs.goTo(2);
    expect(nextRequest().request.params.get('page')).toBe('2');

    runs.refine({ onlyErrors: true, job: 'STANDINGS' });
    const req = nextRequest();
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('status')).toBe('ERROR');
    expect(req.request.params.get('job')).toBe('STANDINGS');
  });

  it('disables the page buttons at the ends', () => {
    const fixture = render();
    nextRequest().flush(page([RUN], 2, 0));
    fixture.detectChanges();
    const [prev, next] = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.pager button')) as HTMLButtonElement[];
    expect(prev.disabled).toBeTrue();
    expect(next.disabled).toBeFalse();
  });

  it('opens the error detail of a run on click', () => {
    const fixture = render();
    nextRequest().flush(page([RUN]));
    fixture.detectChanges();
    ((fixture.nativeElement as HTMLElement).querySelector('tbody tr') as HTMLElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.opened()).toEqual(RUN);
    expect(document.body.querySelector('.error-detail')?.textContent).toBe('HTTP 503 do site');
    fixture.componentInstance.opened.set(null);
    fixture.detectChanges();
  });

  it('shows the error message when the runs cannot be read', () => {
    const fixture = render();
    nextRequest().flush(null, { status: 0, statusText: 'Unknown' });
    fixture.detectChanges();
    expect(fixture.componentInstance.error()).toBe('Sem conexão com a API.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Não foi possível ler as execuções');
  });
});
