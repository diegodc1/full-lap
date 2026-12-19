import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SessionRowComponent } from './session-row.component';
import { Transmission } from '../../../../models/transmission.model';

describe('SessionRowComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideNoopAnimations()] }));

  const band: Transmission = { name: 'Band', platformType: 'TV', url: 'https://band.com.br', color: '#000', sessionUrl: null };
  const f1tv: Transmission = { name: 'F1 TV', platformType: 'YOUTUBE', url: 'https://youtube.com/@f1', color: '#f00', sessionUrl: 'https://youtube.com/watch?v=abc' };

  const renderWith = (transmissions: Transmission[]) => {
    const fixture = TestBed.createComponent(SessionRowComponent);
    fixture.componentRef.setInput('name', 'Corrida');
    fixture.componentRef.setInput('datetime', '2027-03-14T15:00:00');
    fixture.componentRef.setInput('transmissions', transmissions);
    fixture.detectChanges();
    return fixture;
  };

  const render = (datetime: string) => {
    const fixture = TestBed.createComponent(SessionRowComponent);
    fixture.componentRef.setInput('name', 'Corrida');
    fixture.componentRef.setInput('datetime', datetime);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('marks sessions still to come as scheduled', () => {
    expect(render(new Date(Date.now() + 86400000).toISOString()).querySelector('.fl-tag')?.textContent).toBe('Agendada');
  });

  it('marks past sessions as finished', () => {
    expect(render(new Date(Date.now() - 86400000).toISOString()).querySelector('.fl-tag')?.textContent).toBe('Concluída');
  });

  it('shows a placeholder time and no tag when the time is unknown', () => {
    const row = render('');
    expect(row.querySelector('.time')?.textContent).toBe('--:--');
    expect(row.querySelector('.fl-tag')).toBeNull();
  });

  it('hides the where to watch button when the session has no broadcast', () => {
    expect(renderWith([]).nativeElement.querySelector('.watch-toggle')).toBeNull();
  });

  it('does not list channel names beside the status', () => {
    expect(renderWith([band]).nativeElement.textContent).not.toContain('Band');
  });

  it('opens and closes the session channels from the button', async () => {
    const fixture = renderWith([band, f1tv]);
    const root = fixture.nativeElement as HTMLElement;
    const button = root.querySelector('.watch-toggle') as HTMLButtonElement;
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('.watch-panel')).toBeNull();

    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(root.querySelector('.watch-panel')?.id as string);
    expect(Array.from(root.querySelectorAll('.watch-panel a')).map(a => a.getAttribute('href')))
      .toEqual(['https://band.com.br/', 'https://youtube.com/watch?v=abc']);

    button.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(root.querySelector('.watch-panel')).toBeNull();
  });
});
