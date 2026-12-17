import { discardPeriodicTasks, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { environment } from '../../../../../environments/environment';
import { JOBS, page, ROWS } from '../../testing/automations';
import { AutomationsPageComponent, RUNNING_REFRESH_MS } from './automations-page.component';

describe('AutomationsPageComponent', () => {
  let backend: HttpTestingController;
  const url = (path: string) => `${environment.apiUrl}/admin/automations${path}`;

  const RUNNING_JOBS = JOBS.map(j => (j.job === 'STANDINGS' ? { ...j, running: true } : j));

  const render = (jobs = JOBS) => {
    const fixture = TestBed.createComponent(AutomationsPageComponent);
    fixture.detectChanges();
    backend.expectOne(url('/jobs')).flush(jobs);
    backend.expectOne(url('/categories')).flush(ROWS);
    fixture.detectChanges();
    backend.expectOne(r => r.url === url('/runs')).flush(page([]));
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AutomationsPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), MessageService],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('opens on the runs tab and switches to the category grid', () => {
    const fixture = render();
    const el: HTMLElement = fixture.nativeElement;
    expect((el.querySelector('#panel-runs') as HTMLElement).hidden).toBeFalse();
    expect((el.querySelector('#panel-categories') as HTMLElement).hidden).toBeTrue();

    (el.querySelector('#tab-categories') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect((el.querySelector('#panel-categories') as HTMLElement).hidden).toBeFalse();
    expect(el.querySelector('#tab-categories')!.getAttribute('aria-selected')).toBe('true');
  });

  it('offers the categories as run filters', () => {
    const page = render().componentInstance;
    expect(page.categoryOptions()).toEqual([
      { value: 'FORMULA1', label: 'Fórmula 1' },
      { value: 'STOCK_CAR', label: 'Stock Car' },
    ]);
  });

  it('reloads everything on refresh', () => {
    const fixture = render();
    fixture.componentInstance.refresh();
    backend.expectOne(url('/jobs')).flush(JOBS);
    backend.expectOne(url('/categories')).flush(ROWS);
    backend.expectOne(r => r.url === url('/runs')).flush(page([]));
    expect(fixture.componentInstance.loading()).toBeFalse();
  });

  it('does not refresh by itself when nothing is running', fakeAsync(() => {
    render();
    tick(RUNNING_REFRESH_MS * 2);
    backend.expectNone(url('/jobs'));
    discardPeriodicTasks();
  }));

  it('refreshes every 10 s while something runs, then reloads the runs once all is done', fakeAsync(() => {
    const fixture = render(RUNNING_JOBS);
    expect(fixture.componentInstance.anyRunning()).toBeTrue();

    tick(RUNNING_REFRESH_MS);
    backend.expectOne(url('/jobs')).flush(RUNNING_JOBS);
    backend.expectOne(url('/categories')).flush(ROWS);
    backend.expectNone(r => r.url === url('/runs'));

    tick(RUNNING_REFRESH_MS);
    backend.expectOne(url('/jobs')).flush(JOBS);
    backend.expectOne(url('/categories')).flush(ROWS);
    backend.expectOne(r => r.url === url('/runs')).flush(page([]));
    expect(fixture.componentInstance.anyRunning()).toBeFalse();

    tick(RUNNING_REFRESH_MS);
    backend.expectNone(url('/jobs'));
    discardPeriodicTasks();
  }));

  it('stops refreshing when the page is left', fakeAsync(() => {
    const fixture = render(RUNNING_JOBS);
    fixture.destroy();
    tick(RUNNING_REFRESH_MS * 2);
    backend.expectNone(url('/jobs'));
  }));

  it('shows an error when the automations cannot be read', () => {
    const fixture = TestBed.createComponent(AutomationsPageComponent);
    fixture.detectChanges();
    const categories = backend.expectOne(url('/categories'));
    backend.expectOne(url('/jobs')).flush(null, { status: 500, statusText: 'Error' });
    expect(categories.cancelled).toBeTrue();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Não foi possível ler as automações');
  });
});
