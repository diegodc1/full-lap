import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { MessageService } from 'primeng/api';

import { RaceAlertComponent } from './race-alert.component';
import { RaceAlertService } from '../../../../services/race-alert.service';

describe('RaceAlertComponent', () => {
  let fixture: ComponentFixture<RaceAlertComponent>;
  let host: HTMLElement;
  let alerts: jasmine.SpyObj<RaceAlertService>;
  let messages: MessageService;

  beforeEach(async () => {
    alerts = jasmine.createSpyObj<RaceAlertService>('RaceAlertService', ['createAlert']);
    await TestBed.configureTestingModule({
      imports: [RaceAlertComponent],
      providers: [provideNoopAnimations(), MessageService, { provide: RaceAlertService, useValue: alerts }],
    }).compileComponents();

    messages = TestBed.inject(MessageService);
    fixture = TestBed.createComponent(RaceAlertComponent);
    fixture.componentRef.setInput('eventId', 'race-1');
    host = fixture.nativeElement;
    fixture.detectChanges();
  });

  const toggle = () => host.querySelector('.toggle') as HTMLButtonElement;
  const popover = () => host.querySelector('.alert-popover');
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const openPopover = async () => {
    toggle().click();
    await settle();
  };

  it('opens the form floating over the page, without growing the card', async () => {
    const height = host.offsetHeight;
    await openPopover();

    expect(popover()?.getAttribute('role')).toBe('dialog');
    expect(getComputedStyle(popover()!).position).toBe('absolute');
    expect(host.offsetHeight).toBe(height);
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
  });

  it('moves the focus to the e-mail when it opens', async () => {
    await openPopover();
    expect(document.activeElement).toBe(host.querySelector('input[name="email"]'));
  });

  it('closes with Escape and gives the focus back to the card', async () => {
    await openPopover();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await settle();

    expect(popover()).toBeNull();
    expect(document.activeElement).toBe(toggle());
  });

  it('closes on a click outside and stays open on a click inside', async () => {
    await openPopover();
    (host.querySelector('.options .fl-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(popover()).not.toBeNull();

    document.body.click();
    await settle();
    expect(popover()).toBeNull();
  });

  it('marks the chosen options', async () => {
    await openPopover();
    fixture.componentInstance.choose('time', '60');
    fixture.detectChanges();

    const pressed = host.querySelectorAll('[aria-pressed="true"]');
    expect(pressed.length).toBe(1);
    expect(pressed[0].textContent).toBe('1 hora antes');
  });

  const fillForm = () => {
    const alert = fixture.componentInstance;
    alert.form.patchValue({ email: 'fan@example.com' });
    alert.choose('time', '30');
    alert.choose('allRaces', 'false');
  };

  it('saves the alert for this race and closes', async () => {
    alerts.createAlert.and.callFake(request => of(request));
    spyOn(messages, 'add');
    await openPopover();
    fillForm();
    fixture.componentInstance.submit();
    await settle();

    expect(alerts.createAlert).toHaveBeenCalledWith({ eventId: 'race-1', email: 'fan@example.com', time: '30', allRaces: 'false' });
    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'success' }));
    expect(popover()).toBeNull();
    expect(fixture.componentInstance.form.value.email).toBe('');
  });

  it('sends nothing while the form is incomplete', async () => {
    await openPopover();
    fixture.componentInstance.submit();
    expect(alerts.createAlert).not.toHaveBeenCalled();
  });

  it('warns when the alert already exists and keeps the form open', async () => {
    alerts.createAlert.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409, error: 'Alerta já existente' })));
    spyOn(messages, 'add');
    await openPopover();
    fillForm();
    fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(messages.add).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'warn', detail: 'Alerta já existente' }));
    expect(popover()).not.toBeNull();
  });
});
