import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImportRun } from '../../models/import.model';
import { RunHistoryComponent } from './run-history.component';

describe('RunHistoryComponent', () => {
  let fixture: ComponentFixture<RunHistoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RunHistoryComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RunHistoryComponent);
  });

  it('renders highlighted warnings and run notes in history entries', () => {
    const run: ImportRun = {
      id: 'run-1',
      source: 'sportstimes,gemini',
      status: 'SUCCESS',
      startedAt: '2026-12-05T21:30:00Z',
      finishedAt: '2026-12-05T21:30:10Z',
      proposalsCreated: 0,
      error: null,
      warnings: [
        {
          category: 'FORMULA1',
          source: 'sportstimes',
          message: 'Fórmula 1 2027: nenhum calendário publicado encontrado',
        },
      ],
      notes: 'FORMULA1 (2027): 0 eventos encontrados (300 in / 120 out tokens, US$ 0.0001)',
      categories: ['FORMULA1'],
    };

    fixture.componentRef.setInput('runs', [run]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(fixture.nativeElement.querySelector('app-run-warnings .warning-panel')).not.toBeNull();
    expect(text).toContain('Aviso da busca');
    expect(text).toContain('Fórmula 1 2027: nenhum calendário publicado encontrado');
    expect(text).toContain('300 in / 120 out tokens');
  });
});
