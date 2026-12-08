import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { MessageService } from 'primeng/api';
import { Proposal } from '../models/import.model';
import { AdminImportService } from '../services/admin-import.service';
import { AdminDashboardComponent } from './admin-dashboard.component';

const SITE_HEADER_Z_INDEX = 100;

const proposal = (n: number): Proposal => ({
  id: `p${n}`,
  category: 'FORMULA1',
  seasonYear: 2027,
  action: 'NEW',
  status: 'PENDING',
  eventId: null,
  before: null,
  after: {
    name: `GP ${n}`,
    location: 'Interlagos',
    dateInitial: `2027-03-0${n}`,
    dateFinal: `2027-03-0${n}`,
    sessions: [{ name: 'Corrida', type: 'RACE', datetime: `2027-03-0${n}T13:00:00` }],
  },
  createdAt: '2026-12-08T10:00:00',
  decidedAt: null,
});

describe('AdminDashboardComponent confirm bar', () => {
  let api: jasmine.SpyObj<AdminImportService>;
  let fixture: ComponentFixture<AdminDashboardComponent>;
  let page: HTMLElement;
  let cover: HTMLElement | null = null;

  const confirmButton = () => page.querySelector<HTMLButtonElement>('app-confirm-bar button.confirm')!;
  const centre = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const clickAtCentre = (el: Element) => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { x, y } = centre(el);
    (document.elementFromPoint(x, y) as HTMLElement).click();
    fixture.detectChanges();
  };
  const approveAll = () => {
    clickAtCentre(page.querySelector('.bulk-approve')!);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  /** Stands in for the site's sticky header and sub-header lying over the bar. */
  const coverWithSiteHeader = (el: Element) => {
    const r = el.getBoundingClientRect();
    cover = document.createElement('div');
    Object.assign(cover.style, {
      position: 'fixed', left: '0', right: '0', top: `${r.top}px`, height: `${r.height}px`, zIndex: `${SITE_HEADER_Z_INDEX}`,
    });
    document.body.appendChild(cover);
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<AdminImportService>('AdminImportService', ['pendingProposals', 'runs', 'decide', 'categories']);
    api.pendingProposals.and.returnValue(of([1, 2, 3, 4, 5, 6].map(proposal)));
    api.runs.and.returnValue(of([]));
    TestBed.configureTestingModule({
      imports: [AdminDashboardComponent],
      providers: [provideNoopAnimations(), { provide: AdminImportService, useValue: api }],
    });
    fixture = TestBed.createComponent(AdminDashboardComponent);
    fixture.detectChanges();
    page = fixture.nativeElement;
  });

  afterEach(() => cover?.remove());

  it('shows the whole bar inside the window after Aprovar todas', () => {
    approveAll();
    const bar = page.querySelector('app-confirm-bar .bar')!.getBoundingClientRect();
    expect(bar.top).toBeGreaterThanOrEqual(0);
    expect(bar.bottom).toBeLessThanOrEqual(window.innerHeight);
    const { x, y } = centre(confirmButton());
    expect(document.elementFromPoint(x, y)?.closest('button.confirm')).toBe(confirmButton());
  });

  it('keeps the whole bar in the window at the end of the page, below the site footer', () => {
    approveAll();
    cover = document.createElement('footer');
    cover.style.height = '1500px';
    page.after(cover);
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    const bar = page.querySelector('app-confirm-bar .bar')!.getBoundingClientRect();
    expect(bar.top).toBeGreaterThanOrEqual(0);
    expect(bar.bottom).toBeLessThanOrEqual(window.innerHeight);
  });

  it('keeps Confirmar clickable above the sticky site header', () => {
    approveAll();
    coverWithSiteHeader(confirmButton());
    const { x, y } = centre(confirmButton());
    expect(document.elementFromPoint(x, y)?.closest('button.confirm')).toBe(confirmButton());
  });

  it('saves the decisions through the API when Confirmar is clicked', () => {
    api.decide.and.returnValue(of(undefined));
    approveAll();
    clickAtCentre(confirmButton());
    const save = Array.from(document.querySelectorAll<HTMLButtonElement>('.p-dialog button')).find(b => /gravar/i.test(b.textContent ?? ''));
    expect(save).withContext('the summary dialog opens').toBeDefined();
    save!.click();
    fixture.detectChanges();
    expect(api.decide).toHaveBeenCalledOnceWith({ approve: [1, 2, 3, 4, 5, 6].map(n => ({ id: `p${n}` })), reject: [] });
    expect(page.querySelector('app-confirm-bar')).toBeNull();
  });

  it('tells the admin when saving fails', () => {
    api.decide.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const messages = fixture.debugElement.injector.get(MessageService);
    spyOn(messages, 'add');
    approveAll();
    fixture.componentInstance.save();
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error', summary: 'Nada foi gravado' }));
    expect(confirmButton().disabled).toBeFalse();
  });

  it('keeps summary counts and Confirmar working even when a proposal lacks confidence or session time', () => {
    api.decide.and.returnValue(of(undefined));
    const malformed: Proposal = {
      ...proposal(7),
      category: 'IMSA',
      after: {
        name: 'Sebring 12h',
        location: 'Sebring',
        dateInitial: '2027-03-15',
        dateFinal: '2027-03-16',
        sessions: [
          { name: 'Corrida', type: 'RACE', datetime: null as unknown as string },
          { name: 'Classificação', type: 'QUALIFYING', datetime: '2027-03-14' },
        ],
      },
      sources: [
        {
          sourceKey: 'official:imsa',
          label: 'Site oficial',
          url: null,
          confidence: undefined as unknown as 'HIGH',
          fetchedAt: '2026-12-08T00:00:00Z',
          snapshot: null,
        },
      ],
    };
    api.pendingProposals.and.returnValue(of([proposal(1), malformed]));

    fixture.componentInstance.reload();
    fixture.detectChanges();

    expect(page.querySelector('app-review-summary .total .value')?.textContent?.trim()).toBe('2');

    clickAtCentre(page.querySelector('.bulk-approve')!);
    expect(confirmButton().textContent?.trim()).toBe('Confirmar (1)');
    expect(confirmButton().disabled).toBeFalse();

    clickAtCentre(confirmButton());
    const save = Array.from(document.querySelectorAll<HTMLButtonElement>('.p-dialog button')).find(b => /gravar/i.test(b.textContent ?? ''));
    expect(save).withContext('the summary dialog opens even with incomplete proposal metadata').toBeDefined();
    save!.click();
    fixture.detectChanges();
    expect(api.decide).toHaveBeenCalledOnceWith({ approve: [{ id: 'p1' }], reject: [] });
  });
});
