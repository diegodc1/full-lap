import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MessageService } from 'primeng/api';
import { environment } from '../../../../../environments/environment';
import { NO_PHOTO_PROPOSAL, PHOTO_PROPOSAL, photoOption } from '../../testing/circuit-photos';
import { CircuitPhotosPageComponent } from './circuit-photos-page.component';

describe('CircuitPhotosPageComponent', () => {
  let backend: HttpTestingController;
  let messages: MessageService;
  const url = (path = '') => `${environment.apiUrl}/admin/circuit-photos${path}`;

  const render = () => {
    const fixture = TestBed.createComponent(CircuitPhotosPageComponent);
    fixture.detectChanges();
    backend.expectOne(url()).flush([PHOTO_PROPOSAL, NO_PHOTO_PROPOSAL]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CircuitPhotosPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), MessageService],
    });
    backend = TestBed.inject(HttpTestingController);
    messages = TestBed.inject(MessageService);
    spyOn(messages, 'add');
  });

  afterEach(() => backend.verify());

  it('lists one card per circuit waiting for a choice', () => {
    const el: HTMLElement = render().nativeElement;
    expect(el.querySelectorAll('app-circuit-photo-card').length).toBe(2);
  });

  it('saves the chosen photo and takes the circuit off the list', () => {
    const fixture = render();
    const page = fixture.componentInstance;

    page.approve(PHOTO_PROPOSAL, 'B.jpg');
    const req = backend.expectOne(url('/p1/approve'));
    expect(req.request.body).toEqual({ fileName: 'B.jpg' });
    req.flush(null);

    expect(page.proposals().map(p => p.id)).toEqual(['p2']);
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ summary: 'Foto salva' }));
  });

  it('discards a circuit', () => {
    const page = render().componentInstance;

    page.discard(NO_PHOTO_PROPOSAL);
    backend.expectOne(url('/p2/discard')).flush(null);

    expect(page.proposals().map(p => p.id)).toEqual(['p1']);
  });

  it('replaces only that circuit\'s options after "search others"', () => {
    const page = render().componentInstance;
    const fresh = { ...PHOTO_PROPOSAL, options: [photoOption('D.jpg'), photoOption('E.jpg'), photoOption('F.jpg')] };

    page.searchOthers(PHOTO_PROPOSAL);
    backend.expectOne(url('/p1/search-others')).flush(fresh);

    expect(page.proposals()[0].options.map(o => o.fileName)).toEqual(['D.jpg', 'E.jpg', 'F.jpg']);
    expect(page.proposals()[1]).toEqual(NO_PHOTO_PROPOSAL);
  });

  it('warns when there are no new photos and keeps the current options', () => {
    const page = render().componentInstance;

    page.searchOthers(PHOTO_PROPOSAL);
    backend.expectOne(url('/p1/search-others')).flush({}, { status: 404, statusText: 'Not Found' });

    expect(page.proposals()[0]).toEqual(PHOTO_PROPOSAL);
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({
      severity: 'warn', detail: 'Nenhuma foto nova encontrada para este circuito.',
    }));
    expect(page.busy()).toBeNull();
  });
});
