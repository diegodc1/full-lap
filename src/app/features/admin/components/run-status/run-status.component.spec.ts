import { TestBed } from '@angular/core/testing';
import { LastRun } from '../../models/automation.model';
import { RunStatusComponent } from './run-status.component';

describe('RunStatusComponent', () => {
  const LAST: LastRun = {
    status: 'ERROR', trigger: 'SCHEDULE', startedAt: '2026-12-14T10:00:00', finishedAt: '2026-12-14T10:00:05',
    summary: 'Falhou ao ler',
  };

  const render = (inputs: { lastRun?: LastRun | null; running?: boolean; detailed?: boolean }) => {
    const fixture = TestBed.createComponent(RunStatusComponent);
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('shows the status and when it ran, with the summary as tooltip', () => {
    const el = render({ lastRun: LAST });
    expect(el.textContent).toContain('Erro');
    expect(el.textContent).toContain('14/12/2026, 10:00');
    expect(el.querySelector('.last')!.getAttribute('title')).toBe('Falhou ao ler');
    expect(el.querySelector('.details')).toBeNull();
  });

  it('adds trigger, duration and summary when detailed', () => {
    const el = render({ lastRun: LAST, detailed: true });
    expect(el.querySelector('.details')!.textContent).toBe('Agendado · 5 s');
    expect(el.querySelector('.summary')!.textContent).toBe('Falhou ao ler');
  });

  it('says it never ran', () => {
    expect(render({ lastRun: null }).textContent).toContain('Nunca rodou');
  });

  it('shows "Rodando agora" and hides the unfinished current run', () => {
    const el = render({ lastRun: { ...LAST, finishedAt: null }, running: true });
    expect(el.querySelector('.running')!.textContent).toContain('Rodando agora');
    expect(el.querySelector('.last')).toBeNull();
    expect(el.textContent).not.toContain('Nunca rodou');
  });

  it('keeps the previous finished run under "Rodando agora"', () => {
    const el = render({ lastRun: LAST, running: true });
    expect(el.querySelector('.running')).not.toBeNull();
    expect(el.textContent).toContain('Erro');
  });
});
