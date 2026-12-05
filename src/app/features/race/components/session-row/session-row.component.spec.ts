import { TestBed } from '@angular/core/testing';
import { SessionRowComponent } from './session-row.component';

describe('SessionRowComponent', () => {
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
});
