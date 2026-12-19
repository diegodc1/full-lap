import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ConfirmationService, MessageService } from 'primeng/api';
import { environment } from '../../../../../environments/environment';
import { RULE, RULE_ALL } from '../../testing/transmissions';
import { TransmissionRulesPageComponent } from './transmission-rules-page.component';

describe('TransmissionRulesPageComponent', () => {
  let backend: HttpTestingController;
  let messages: MessageService;
  const api = (path: string) => `${environment.apiUrl}/admin/${path}`;
  const rules = (method: string) => backend.expectOne(r => r.method === method && r.url === api('transmission-rules'));

  const render = () => {
    const fixture = TestBed.createComponent(TransmissionRulesPageComponent);
    fixture.detectChanges();
    rules('GET').flush([RULE, RULE_ALL]);
    backend.expectOne(r => r.url === api('categories')).flush([]);
    backend.expectOne(r => r.url === api('transmissions')).flush([]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TransmissionRulesPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), MessageService, ConfirmationService],
    });
    backend = TestBed.inject(HttpTestingController);
    messages = TestBed.inject(MessageService);
    spyOn(messages, 'add');
  });

  afterEach(() => backend.verify());

  it('warns that rules apply by themselves and never touch manual links', () => {
    const text = (render().nativeElement as HTMLElement).textContent;
    expect(text).toContain('valem automaticamente para as sessões futuras');
    expect(text).toContain('nunca tiram nem trocam um vínculo feito à mão');
  });

  it('lists the rules with their scope and channels', () => {
    const text = (render().nativeElement as HTMLElement).textContent;
    expect(text).toContain('Fórmula 1 · 2027');
    expect(text).toContain('Corrida');
    expect(text).toContain('Todas as sessões');
    expect(text).toContain('Band, F1 TV');
  });

  it('creates a rule and tells how many sessions were linked', () => {
    const page = render().componentInstance;
    page.openNew();
    page.save({ categoryId: 'c1', seasonYear: 2027, sessionType: null, transmissionIds: ['t1'] });

    const req = rules('POST');
    expect(req.request.body.sessionType).toBeNull();
    req.flush({ ...RULE_ALL, linkedSessions: 12 });
    rules('GET').flush([RULE_ALL]);

    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ detail: '12 sessões futuras receberam os canais.' }));
    expect(page.formOpen()).toBeFalse();
  });

  it('edits with a PUT', () => {
    const page = render().componentInstance;
    page.act({ action: 'edit', id: 'r1' });
    page.save({ categoryId: 'c1', seasonYear: 2027, sessionType: 'RACE', transmissionIds: ['t1'] });
    backend.expectOne(r => r.method === 'PUT' && r.url === api('transmission-rules/r1')).flush({ ...RULE, linkedSessions: 0 });
    rules('GET').flush([RULE]);
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ detail: 'Nenhuma sessão futura precisou de vínculo novo.' }));
  });

  it('explains a duplicated rule on 409', () => {
    const page = render().componentInstance;
    page.save({ categoryId: 'c1', seasonYear: 2027, sessionType: 'RACE', transmissionIds: ['t1'] });
    rules('POST').flush(null, { status: 409, statusText: 'Conflict' });
    expect(messages.add).toHaveBeenCalledWith(
      jasmine.objectContaining({ severity: 'error', detail: jasmine.stringContaining('Já existe uma regra') }));
    expect(page.saving()).toBeFalse();
  });

  it('deletes after confirming', () => {
    const page = render().componentInstance;
    spyOn(TestBed.inject(ConfirmationService), 'confirm').and.callFake(c => c.accept?.() as never);
    page.act({ action: 'remove', id: 'r1' });
    backend.expectOne(r => r.method === 'DELETE' && r.url === api('transmission-rules/r1'))
      .flush(null, { status: 204, statusText: 'No Content' });
    rules('GET').flush([RULE_ALL]);
    expect(page.items().map(r => r.id)).toEqual(['r2']);
  });
});
