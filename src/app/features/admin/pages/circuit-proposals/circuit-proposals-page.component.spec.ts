import { ComponentFixture, discardPeriodicTasks, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { MessageService } from 'primeng/api';
import { AdminCircuit } from '../../models/admin.model';
import { CircuitInfoRun, CircuitProposal } from '../../models/circuit-info.model';
import { AdminApiService } from '../../services/admin-api.service';
import { AdminCircuitInfoService } from '../../services/admin-circuit-info.service';
import { CIRCUIT_PROPOSAL } from '../../testing/circuit-proposal';
import { CircuitProposalsPageComponent } from './circuit-proposals-page.component';

const run = (over: Partial<CircuitInfoRun> = {}): CircuitInfoRun => ({
  running: false, startedAt: null, finishedAt: null, total: 0, processed: 0, proposalsCreated: 0, unchanged: 0,
  alreadyPending: 0, alreadyDecided: 0, failed: 0, warnings: [], ...over,
});

const SECOND: CircuitProposal = { ...CIRCUIT_PROPOSAL, id: 'p2', circuitId: 'c2', circuitName: 'Velocitta' };

describe('CircuitProposalsPageComponent', () => {
  let api: jasmine.SpyObj<AdminCircuitInfoService>;
  let messages: jasmine.SpyObj<MessageService>;
  let circuits: jasmine.Spy;
  let fixture: ComponentFixture<CircuitProposalsPageComponent>;
  let page: CircuitProposalsPageComponent;

  const create = () => {
    fixture = TestBed.createComponent(CircuitProposalsPageComponent);
    page = fixture.componentInstance;
    fixture.detectChanges();
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const error = (status: number, message?: string) =>
    throwError(() => new HttpErrorResponse({ status, error: message ? { message } : null, url: 'http://api/info/proposals/p1/approve' }));

  beforeEach(() => {
    api = jasmine.createSpyObj<AdminCircuitInfoService>('AdminCircuitInfoService',
      ['pendingProposals', 'run', 'fetchAll', 'approve', 'reject']);
    messages = jasmine.createSpyObj<MessageService>('MessageService', ['add']);
    api.pendingProposals.and.returnValue(of([CIRCUIT_PROPOSAL, SECOND]));
    api.run.and.returnValue(of(run()));
    api.approve.and.returnValue(of(undefined));
    api.reject.and.returnValue(of(undefined));
    circuits = jasmine.createSpy('list').and.returnValue(of([{ id: 'c1', layoutImageUrl: 'https://cdn.example.com/l.png' } as AdminCircuit]));
    TestBed.configureTestingModule({
      imports: [CircuitProposalsPageComponent],
      providers: [
        provideNoopAnimations(),
        { provide: AdminCircuitInfoService, useValue: api },
        { provide: AdminApiService, useValue: { circuits: { list: circuits } } },
        { provide: MessageService, useValue: messages },
      ],
    });
  });

  it('lists the pending proposals', () => {
    create();
    expect(fixture.nativeElement.querySelectorAll('app-circuit-proposal-card').length).toBe(2);
  });

  it('gives each card its circuit, for the current images', () => {
    create();
    const [first, second] = fixture.nativeElement.querySelectorAll('app-circuit-proposal-card');
    expect(first.querySelector('figure img').getAttribute('src')).toBe('https://cdn.example.com/l.png');
    expect(second.querySelector('figure .none')?.textContent).toContain('sem imagem');
  });

  it('still shows the proposals when the circuits do not load', () => {
    circuits.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    create();
    expect(fixture.nativeElement.querySelectorAll('app-circuit-proposal-card').length).toBe(2);
  });

  it('shows the empty state when nothing is pending', () => {
    api.pendingProposals.and.returnValue(of([]));
    create();
    expect(text()).toContain('Nada para revisar');
  });

  it('sends each pick on Confirmar and drops the saved ones', () => {
    create();
    page.decide('p1', { decision: 'APPROVE', fields: ['CITY'] });
    page.decide('p2', { decision: 'REJECT', fields: null });
    page.save();
    expect(api.approve).toHaveBeenCalledOnceWith('p1', ['CITY']);
    expect(api.reject).toHaveBeenCalledOnceWith('p2');
    expect(page.proposals()).toEqual([]);
    expect(page.drafts().size).toBe(0);
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'success', detail: '1 aprovadas e 1 rejeitadas.' }));
  });

  it('shows the field the API refused and keeps the pick', () => {
    api.approve.and.returnValue(error(400, 'Valor inválido para latitude'));
    create();
    page.decide('p1', { decision: 'APPROVE', fields: null });
    page.save();
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ detail: 'Interlagos: Valor inválido para latitude' }));
    expect(page.drafts().has('p1')).toBeTrue();
    expect(api.pendingProposals).toHaveBeenCalledTimes(1);
  });

  it('reloads when the circuit changed after the proposal', () => {
    api.approve.and.returnValue(error(409));
    create();
    page.decide('p1', { decision: 'APPROVE', fields: null });
    page.save();
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ summary: 'Circuito mudou' }));
    expect(api.pendingProposals).toHaveBeenCalledTimes(2);
  });

  it('follows Buscar todos until it ends, then reloads and reports', fakeAsync(() => {
    api.fetchAll.and.returnValue(of(run({ running: true, total: 3 })));
    create();
    api.run.and.returnValues(of(run({ running: true, total: 3, processed: 1 })), of(run({ total: 3, processed: 3, proposalsCreated: 2 })));
    page.fetchAll();
    fixture.detectChanges();
    expect(page.running()).toBeTrue();
    tick(2000);
    fixture.detectChanges();
    expect(text()).toContain('Lendo 1 de 3 circuitos');
    tick(2000);
    expect(page.running()).toBeFalse();
    expect(api.pendingProposals).toHaveBeenCalledTimes(2);
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ summary: 'Busca concluída', detail: '2 propostas novas.' }));
    discardPeriodicTasks();
  }));

  it('follows a search already running when Buscar todos is refused with 409', fakeAsync(() => {
    api.fetchAll.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    create();
    api.run.and.returnValue(of(run({ total: 1, processed: 1 })));
    page.fetchAll();
    tick(2000);
    expect(api.run).toHaveBeenCalledTimes(2);
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ summary: 'Busca concluída' }));
    discardPeriodicTasks();
  }));
});
