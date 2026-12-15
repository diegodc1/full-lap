import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { AdminAutomationsService } from './admin-automations.service';

describe('AdminAutomationsService', () => {
  let api: AdminAutomationsService;
  let backend: HttpTestingController;
  const url = (path: string) => `${environment.apiUrl}/admin/automations${path}`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AdminAutomationsService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('lists the jobs', () => {
    api.jobs().subscribe(list => expect(list.length).toBe(0));
    const req = backend.expectOne(url('/jobs'));
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('asks for a page of runs with only the filters that are set', () => {
    api.runs({ job: null, category: null, onlyErrors: false, page: 0 }).subscribe();
    const req = backend.expectOne(r => r.url === url('/runs'));
    expect(req.request.params.keys().sort()).toEqual(['page', 'size']);
    expect(req.request.params.get('size')).toBe('20');
    req.flush({ content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 });
  });

  it('filters runs by job, category and errors', () => {
    api.runs({ job: 'STANDINGS', category: 'FORMULA1', onlyErrors: true, page: 2 }).subscribe();
    const req = backend.expectOne(r => r.url === url('/runs'));
    expect(req.request.params.get('job')).toBe('STANDINGS');
    expect(req.request.params.get('category')).toBe('FORMULA1');
    expect(req.request.params.get('status')).toBe('ERROR');
    expect(req.request.params.get('page')).toBe('2');
    req.flush({ content: [], totalElements: 0, totalPages: 0, number: 2, size: 20 });
  });

  it('lists the categories with their functions', () => {
    api.categories().subscribe();
    const req = backend.expectOne(url('/categories'));
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('turns a job on or off for a category', () => {
    api.setEnabled('FORMULA1', 'STANDINGS', false).subscribe();
    const req = backend.expectOne(url('/categories/FORMULA1/STANDINGS'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ enabled: false });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('runs a job for one category or for all', () => {
    api.run('STANDINGS', 'FORMULA1').subscribe();
    api.run('CIRCUIT_INFO').subscribe();
    const [one, all] = backend.match(url('/run'));
    expect(one.request.method).toBe('POST');
    expect(one.request.body).toEqual({ job: 'STANDINGS', category: 'FORMULA1' });
    expect(all.request.body).toEqual({ job: 'CIRCUIT_INFO' });
    one.flush({ runId: 'a' }, { status: 202, statusText: 'Accepted' });
    all.flush({ runId: 'b' }, { status: 202, statusText: 'Accepted' });
  });
});
