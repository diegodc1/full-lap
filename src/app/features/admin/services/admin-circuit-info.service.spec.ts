import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { AdminCircuitInfoService } from './admin-circuit-info.service';

describe('AdminCircuitInfoService', () => {
  let api: AdminCircuitInfoService;
  let backend: HttpTestingController;
  const url = (path: string) => `${environment.apiUrl}/admin/circuits${path}`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AdminCircuitInfoService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('asks Wikidata suggestions for one circuit', () => {
    api.suggestions('c1').subscribe(list => expect(list[0].id).toBe('Q171387'));
    const req = backend.expectOne(url('/c1/wikidata-suggestions'));
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 'Q171387', label: 'Interlagos', description: 'circuito' }]);
  });

  it('starts the read for one circuit and for all', () => {
    api.fetch('c1').subscribe();
    api.fetchAll().subscribe();
    expect(backend.expectOne(url('/c1/info/fetch')).request.method).toBe('POST');
    expect(backend.expectOne(url('/info/fetch-all')).request.method).toBe('POST');
  });

  it('follows the run', () => {
    api.run().subscribe(r => expect(r.running).toBeTrue());
    backend.expectOne(url('/info/run')).flush({ running: true });
  });

  it('lists only the pending proposals', () => {
    api.pendingProposals().subscribe();
    const req = backend.expectOne(r => r.url === url('/info/proposals'));
    expect(req.request.params.get('status')).toBe('PENDING');
    req.flush([]);
  });

  it('approves everything without a body and only the chosen fields with one', () => {
    api.approve('p1').subscribe();
    api.approve('p2', ['CITY', 'PHOTO']).subscribe();
    expect(backend.expectOne(url('/info/proposals/p1/approve')).request.body).toBeNull();
    expect(backend.expectOne(url('/info/proposals/p2/approve')).request.body).toEqual({ fields: ['CITY', 'PHOTO'] });
  });

  it('rejects a proposal', () => {
    api.reject('p1').subscribe();
    expect(backend.expectOne(url('/info/proposals/p1/reject')).request.method).toBe('POST');
  });
});
