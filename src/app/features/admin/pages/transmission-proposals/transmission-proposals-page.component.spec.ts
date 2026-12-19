import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MessageService } from 'primeng/api';
import { environment } from '../../../../../environments/environment';
import { AI_PROPOSAL, NEW_CHANNEL_PROPOSAL, YOUTUBE_PROPOSAL } from '../../testing/transmissions';
import { TransmissionProposalsPageComponent } from './transmission-proposals-page.component';

describe('TransmissionProposalsPageComponent', () => {
  let backend: HttpTestingController;
  let messages: MessageService;
  const url = (path = '') => `${environment.apiUrl}/admin/transmission-proposals${path}`;
  const noContent = { status: 204, statusText: 'No Content' };

  const render = () => {
    const fixture = TestBed.createComponent(TransmissionProposalsPageComponent);
    fixture.detectChanges();
    backend.expectOne(r => r.url === url() && r.params.get('status') === 'PENDING')
      .flush([AI_PROPOSAL, YOUTUBE_PROPOSAL, NEW_CHANNEL_PROPOSAL]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TransmissionProposalsPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), MessageService],
    });
    backend = TestBed.inject(HttpTestingController);
    messages = TestBed.inject(MessageService);
    spyOn(messages, 'add');
  });

  afterEach(() => backend.verify());

  it('lists a card per proposal with origin, confidence and source link', () => {
    const el: HTMLElement = render().nativeElement;
    expect(el.querySelectorAll('app-transmission-proposal-card').length).toBe(3);
    expect(el.textContent).toContain('YouTube');
    expect(el.textContent).toContain('Confiança alta');
    expect(el.querySelector<HTMLAnchorElement>('a[href="https://www.band.uol.com.br/esportes/f1"]')?.rel).toContain('noopener');
  });

  it('shows a suggested new channel as such', () => {
    const el: HTMLElement = render().nativeElement;
    expect(el.textContent).toContain('Canal novo sugerido');
    expect(el.textContent).toContain('Canal Novo');
  });

  it('marks every proposal at once and counts them in the confirm bar', () => {
    const fixture = render();
    fixture.componentInstance.decideAll('APPROVE');
    fixture.detectChanges();
    expect(fixture.componentInstance.stats().approving).toBe(3);
    expect((fixture.nativeElement as HTMLElement).querySelector('app-confirm-bar')).not.toBeNull();
  });

  it('sends each decision in order and takes the proposals off the list', () => {
    const page = render().componentInstance;
    page.decide('p1', 'APPROVE');
    page.decide('p3', 'REJECT');

    page.save();
    backend.expectOne(url('/p1/approve')).flush(null, noContent);
    backend.expectOne(url('/p3/reject')).flush(null, noContent);

    expect(page.proposals().map(p => p.id)).toEqual(['p2']);
    expect(page.drafts().size).toBe(0);
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ summary: 'Gravado', detail: '1 aprovadas e 1 rejeitadas.' }));
  });

  it('stops at the first refusal and reloads the list on 409', () => {
    const page = render().componentInstance;
    page.decide('p1', 'APPROVE');
    page.decide('p2', 'APPROVE');

    page.save();
    backend.expectOne(url('/p1/approve')).flush(null, { status: 409, statusText: 'Conflict' });

    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error', summary: 'Proposta não gravada' }));
    backend.expectOne(r => r.url === url()).flush([YOUTUBE_PROPOSAL]);
    expect(page.saving()).toBeFalse();
  });

  it('shows an empty state when nothing is pending', () => {
    const fixture = TestBed.createComponent(TransmissionProposalsPageComponent);
    fixture.detectChanges();
    backend.expectOne(r => r.url === url()).flush([]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nada para revisar');
  });
});
