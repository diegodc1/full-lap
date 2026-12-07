import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { AdminApiService } from './admin-api.service';

describe('AdminApiService', () => {
  let api: AdminApiService;
  let backend: HttpTestingController;
  const url = (path: string) => `${environment.apiUrl}/admin${path}`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AdminApiService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('lists with only the filters that are set', () => {
    api.events.list({ categoryId: 'c1', seasonId: null, includeDeleted: false }).subscribe();
    const req = backend.expectOne(r => r.url === url('/events'));
    expect(req.request.params.get('categoryId')).toBe('c1');
    expect(req.request.params.has('seasonId')).toBeFalse();
    expect(req.request.params.get('includeDeleted')).toBe('false');
    req.flush([]);
  });

  it('creates with POST and updates with PUT on the record', () => {
    const body = { name: 'Interlagos', description: null, length: 4.309, yearInauguration: 1940, qtdCurves: 15, country: 'Brasil', pathImage: null };
    api.circuits.create(body).subscribe();
    const created = backend.expectOne(url('/circuits'));
    expect(created.request.method).toBe('POST');
    expect(created.request.body).toEqual(body);
    created.flush({ id: 'x', ...body });

    api.circuits.update('x', body).subscribe();
    expect(backend.expectOne(url('/circuits/x')).request.method).toBe('PUT');
  });

  it('always sends confirm=true when deleting', () => {
    api.seasons.remove('s1').subscribe();
    const req = backend.expectOne(r => r.url === url('/seasons/s1'));
    expect(req.request.method).toBe('DELETE');
    expect(req.request.params.get('confirm')).toBe('true');
    req.flush({ id: 's1', action: 'SOFT_DELETED', reason: 'events=3' });
  });

  it('restores a soft-deleted record', () => {
    api.transmissions.restore('t1').subscribe();
    expect(backend.expectOne(url('/transmissions/t1/restore')).request.method).toBe('POST');
  });

  it('switches a category visibility with PATCH', () => {
    api.setCategoryVisibility('c1', false).subscribe();
    const req = backend.expectOne(url('/categories/c1/visibility'));
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ visible: false });
  });

  it('uploads an image as multipart field "file"', () => {
    const file = new File(['x'], 'card.png', { type: 'image/png' });
    api.uploadImage(file).subscribe();
    const req = backend.expectOne(url('/uploads/images'));
    expect(req.request.body instanceof FormData).toBeTrue();
    expect((req.request.body as FormData).get('file')).toEqual(file);
  });

  it('reads news by category and renews the cache', () => {
    api.news('FORMULA1').subscribe();
    const list = backend.expectOne(r => r.url === url('/news'));
    expect(list.request.params.get('category')).toBe('FORMULA1');
    expect(list.request.params.get('limit')).toBe('50');
    list.flush([]);

    api.news(null).subscribe();
    expect(backend.expectOne(r => r.url === url('/news')).request.params.has('category')).toBeFalse();

    api.refreshNews().subscribe();
    expect(backend.expectOne(url('/news/refresh')).request.method).toBe('POST');
  });
});
