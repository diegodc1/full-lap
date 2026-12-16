import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { CircuitSummary } from '../models/circuit.model';
import { CircuitService } from './circuit.service';

describe('CircuitService', () => {
  let service: CircuitService;
  let backend: HttpTestingController;
  const url = `${environment.apiUrl}/circuits`;
  const interlagos: CircuitSummary = {
    id: 'c1', name: 'Interlagos', slug: 'interlagos', description: 'Autódromo José Carlos Pace',
    city: 'São Paulo', country: 'Brasil', pathImage: '',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CircuitService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('asks the API for the light list the circuit cards need', () => {
    let received: CircuitSummary[] | undefined;
    service.getCircuitSummaries().subscribe(list => (received = list));

    const req = backend.expectOne(r => r.url === url);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('view')).toBe('summary');
    req.flush([interlagos]);
    expect(received).toEqual([interlagos]);
  });

  it('keeps the circuit page on the full answer by slug', () => {
    service.getCircuitBySlug('interlagos').subscribe();

    const req = backend.expectOne(`${url}/slug/interlagos`);
    expect(req.request.params.keys()).toEqual([]);
    req.flush(interlagos);
  });

  it('shares one summary list between callers and asks again after a failure', () => {
    const failures: unknown[] = [];
    service.getSharedCircuitSummaries().subscribe({ error: e => failures.push(e) });
    service.getSharedCircuitSummaries().subscribe({ error: e => failures.push(e) });
    backend.expectOne(r => r.url === url).flush('down', { status: 503, statusText: 'Unavailable' });

    let received: CircuitSummary[] | undefined;
    service.getSharedCircuitSummaries().subscribe(list => (received = list));
    backend.expectOne(r => r.url === url).flush([interlagos]);
    service.getSharedCircuitSummaries().subscribe();

    expect(failures.length).toBe(2);
    expect(received).toEqual([interlagos]);
  });
});
