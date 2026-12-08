import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { MessageService } from 'primeng/api';
import { AdminStandingsService } from '../../services/admin-standings.service';
import { standingProposal } from '../../testing/standing-proposal';
import { StandingsPageComponent } from './standings-page.component';

describe('StandingsPageComponent', () => {
  let api: jasmine.SpyObj<AdminStandingsService>;
  let messages: jasmine.SpyObj<MessageService>;

  const render = () => {
    const fixture = TestBed.createComponent(StandingsPageComponent);
    fixture.detectChanges();
    return fixture;
  };
  const conflict = () => throwError(() => new HttpErrorResponse({ status: 409 }));

  beforeEach(() => {
    api = jasmine.createSpyObj<AdminStandingsService>('AdminStandingsService', ['pendingProposals', 'readers', 'run', 'approve', 'reject']);
    messages = jasmine.createSpyObj<MessageService>('MessageService', ['add']);
    api.readers.and.returnValue(of([{ category: 'WEC', source: 'wec', kinds: ['DRIVERS'], url: null, sourceName: 'FIA WEC', sourceUrl: null }]));
    api.pendingProposals.and.returnValue(of([standingProposal(), standingProposal({ id: 'p2', category: 'STOCK_CAR', categoryName: 'Stock Car', kind: 'TEAMS' })]));
    TestBed.configureTestingModule({
      imports: [StandingsPageComponent],
      providers: [
        provideNoopAnimations(),
        { provide: AdminStandingsService, useValue: api },
        { provide: MessageService, useValue: messages },
      ],
    });
  });

  it('shows each category with its proposals and the diff', () => {
    const page = render().nativeElement as HTMLElement;
    expect(Array.from(page.querySelectorAll('h2')).map(h => h.textContent)).toEqual(['Fórmula 1', 'Stock Car']);
    expect(page.querySelector('app-standings-proposal .diff')?.textContent).toContain('2 → 1');
    const source = page.querySelector<HTMLAnchorElement>('.meta a');
    expect(source?.target).toBe('_blank');
    expect(source?.rel).toContain('noopener');
  });

  it('filters by category', () => {
    const fixture = render();
    fixture.componentInstance.toggleCategory('STOCK_CAR');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-standings-proposal').length).toBe(1);
  });

  it('drops an approved proposal from the list', () => {
    api.approve.and.returnValue(of(undefined));
    const fixture = render();
    fixture.componentInstance.decide(standingProposal(), 'approve');
    expect(api.approve).toHaveBeenCalledWith('p1');
    expect(fixture.componentInstance.proposals().map(p => p.id)).toEqual(['p2']);
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'success', summary: 'Aprovada' }));
  });

  it('explains a 409 and reloads the list instead of dropping the proposal', () => {
    api.approve.and.returnValue(conflict());
    const fixture = render();
    fixture.componentInstance.decide(standingProposal(), 'approve');
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({
      severity: 'error',
      summary: 'Proposta desatualizada',
      detail: jasmine.stringContaining('mudou depois desta proposta'),
    }));
    expect(api.pendingProposals).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.deciding().size).toBe(0);
  });

  it('opens the category picker, then reports the search and reloads', () => {
    api.run.and.returnValue(of({ proposalsCreated: 1, unchanged: 2, alreadyPending: 0, alreadyRejected: 0, warnings: ['WEC: tabela vazia'] }));
    const fixture = render();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.search-btn')!.click();
    expect(api.readers).toHaveBeenCalled();
    expect(api.run).not.toHaveBeenCalled();
    fixture.componentInstance.search().visible.set(false);
    fixture.componentInstance.search().start();
    expect(api.run).toHaveBeenCalledWith({ categories: ['WEC'] });
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({
      severity: 'warn',
      detail: '1 proposta nova, 2 tabelas sem mudança. Avisos: WEC: tabela vazia',
    }));
    expect(api.pendingProposals).toHaveBeenCalledTimes(2);
  });

  it('leaves the report to the picker while it is open', () => {
    api.run.and.returnValue(of({ proposalsCreated: 1, unchanged: 0, alreadyPending: 0, alreadyRejected: 0, warnings: [] }));
    const fixture = render();
    fixture.componentInstance.searchNow();
    fixture.componentInstance.search().start();
    expect(messages.add).not.toHaveBeenCalled();
    expect(api.pendingProposals).toHaveBeenCalledTimes(2);
  });

  it('offers the search when there is nothing to review', () => {
    api.pendingProposals.and.returnValue(of([]));
    const page = render().nativeElement as HTMLElement;
    expect(page.textContent).toContain('Nada para revisar');
    expect(page.querySelector('.search-btn')?.textContent).toContain('Buscar agora');
  });
});
