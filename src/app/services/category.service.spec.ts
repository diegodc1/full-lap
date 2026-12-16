import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { CategoryService } from './category.service';

describe('CategoryService', () => {
  let service: CategoryService;
  let backend: HttpTestingController;
  const url = `${environment.apiUrl}/categories`;
  const turismo = { id: 't', name: 'Turismo Nacional', categoryShort: 'TURISMO_NACIONAL', country: 'Brasil', type: 'CAR' };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CategoryService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('loads the list once and keeps it', () => {
    service.load();
    service.load();
    expect(service.status()).toBe('loading');
    backend.expectOne(url).flush([turismo]);
    expect(service.status()).toBe('ready');
    expect(service.categories()).toEqual([turismo]);
  });

  it('shares one request between load() and every getAllCategories() caller', () => {
    const received: unknown[] = [];
    service.load();
    service.getAllCategories().subscribe(list => received.push(list));
    backend.expectOne(url).flush([turismo]);
    service.getAllCategories().subscribe(list => received.push(list));
    backend.expectNone(url);
    expect(received).toEqual([[turismo], [turismo]]);
  });

  it('retries after an error', () => {
    service.load();
    backend.expectOne(url).flush(null, { status: 500, statusText: 'Error' });
    expect(service.status()).toBe('error');
    service.load();
    backend.expectOne(url).flush([turismo]);
    expect(service.status()).toBe('ready');
  });

  it('names a category picked by key once the list arrives', () => {
    service.selectCategory('TURISMO_NACIONAL');
    expect(service.getCurrentCategory().label).toBe('TURISMO_NACIONAL');
    service.load();
    backend.expectOne(url).flush([turismo]);
    expect(service.getCurrentCategory()).toEqual({ value: 'TURISMO_NACIONAL', label: 'Turismo Nacional' });
  });
});
