import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { AdminStandingsService } from './admin-standings.service';

describe('AdminStandingsService', () => {
  let api: AdminStandingsService;
  let backend: HttpTestingController;
  const url = (path: string) => `${environment.apiUrl}/admin/standings${path}`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AdminStandingsService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('lists only the pending proposals', () => {
    api.pendingProposals().subscribe();
    const req = backend.expectOne(r => r.url === url('/proposals'));
    expect(req.request.params.get('status')).toBe('PENDING');
    req.flush([]);
  });

  it('runs the search for every category when nothing is picked', () => {
    api.run().subscribe();
    const req = backend.expectOne(url('/run'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({ proposalsCreated: 0, unchanged: 0, alreadyPending: 0, alreadyRejected: 0, warnings: [] });
  });

  it('approves and rejects one proposal at a time', () => {
    api.approve('p1').subscribe();
    expect(backend.expectOne(url('/proposals/p1/approve')).request.method).toBe('POST');
    api.reject('p2').subscribe();
    expect(backend.expectOne(url('/proposals/p2/reject')).request.method).toBe('POST');
  });
});
