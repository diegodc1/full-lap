import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../../environments/environment';
import { adminCircuit } from '../../testing/circuit-photos';
import { CircuitPhotoSearchComponent } from './circuit-photo-search.component';

describe('CircuitPhotoSearchComponent', () => {
  let backend: HttpTestingController;
  const circuits = [
    adminCircuit('c1', 'Circuito de Interlagos', 'https://x/a.jpg'),
    adminCircuit('c2', 'Circuito de Suzuka', 'https://x/b.jpg'),
    adminCircuit('c3', 'Circuito Internacional de Xangai'),
  ];

  const open = () => {
    const fixture = TestBed.createComponent(CircuitPhotoSearchComponent);
    fixture.componentInstance.open();
    backend.expectOne(`${environment.apiUrl}/admin/circuits`).flush(circuits);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CircuitPhotoSearchComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations()],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('filters circuits by name and marks every circuit found', () => {
    const search = open().componentInstance;

    search.query.set('xang');
    expect(search.shown().map(c => c.id)).toEqual(['c3']);
    search.toggleAllShown();
    search.query.set('');
    search.toggle('c1');

    expect([...search.chosen()].sort()).toEqual(['c1', 'c3']);
  });

  it('marks all and unmarks all', () => {
    const search = open().componentInstance;

    search.toggleAllShown();
    expect(search.chosen().size).toBe(3);
    search.toggleAllShown();
    expect(search.chosen().size).toBe(0);
  });

  it('runs the manual photo search only for the chosen circuits', () => {
    const fixture = open();
    const search = fixture.componentInstance;
    let started = 0;
    search.started.subscribe(() => started++);
    search.toggle('c2');
    search.toggle('c3');

    search.search();
    const req = backend.expectOne(`${environment.apiUrl}/admin/automations/run`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ job: 'CIRCUIT_PHOTOS', circuitIds: ['c2', 'c3'] });
    req.flush({ runId: 'r1' });

    expect(started).toBe(1);
    expect(search.visible()).toBeFalse();
    expect(search.chosen().size).toBe(0);
  });

  it('keeps the choice and explains when the search is already running', () => {
    const search = open().componentInstance;
    search.toggle('c1');

    search.search();
    backend.expectOne(`${environment.apiUrl}/admin/automations/run`).flush({}, { status: 409, statusText: 'Conflict' });

    expect(search.error()).toContain('em andamento');
    expect(search.chosen().size).toBe(1);
  });
});
