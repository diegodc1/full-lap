import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { defaultChoice, SourceChoice } from '../../models/sources';
import { twoSourceProposal } from '../../testing/source-proposal';
import { SourceCompareComponent } from './source-compare.component';

@Component({
  standalone: true,
  imports: [SourceCompareComponent],
  template: `<app-source-compare [proposal]="proposal" [choice]="choice()" (choiceChange)="choice.set($event)" />`,
})
class HostComponent {
  readonly proposal = twoSourceProposal();
  readonly choice = signal<SourceChoice>(defaultChoice(this.proposal));
}

describe('SourceCompareComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const previewOf = (label: string) => {
    const lines = [...el().querySelectorAll('.preview li, .preview .field')];
    const line = lines.find(l => (l.querySelector('.name, dt')?.textContent ?? '').trim() === label);
    return line?.querySelector('.time, dd')?.textContent?.replace(/\s+/g, ' ').trim();
  };
  const radio = (label: string, source: number) =>
    [...el().querySelectorAll('fieldset')]
      .find(f => f.querySelector('legend')?.textContent?.includes(label))!
      .querySelectorAll<HTMLInputElement>('input[type=radio]')[source];
  const click = (target: HTMLElement) => {
    target.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('updates the preview as soon as a field changes source', () => {
    expect(previewOf('Corrida')).toBe('12/04 13:00');
    click(radio('Corrida', 1));
    expect(previewOf('Corrida')).toBe('12/04 14:00');
    expect(fixture.componentInstance.choice().fields).toEqual({ 'session:RACE#1': 'b' });
  });

  it('follows "Usar esta fonte inteira"', () => {
    click(el().querySelectorAll<HTMLButtonElement>('.source button')[1]);
    expect(previewOf('Datas')).toBe('11/04 a 12/04/2026');
    expect(previewOf('Treino Livre 2')).toBe('11/04 12:00');
    expect(previewOf('Corrida')).toBe('12/04 14:00');
  });

  it('asks only about the fields the sources disagree on', () => {
    const legends = [...el().querySelectorAll('legend')].map(l => l.textContent?.trim().split(/\s+/)[0]);
    expect(legends.length).toBe(5);
    expect(el().querySelector('.agree')?.textContent).toContain('Fim');
  });

  it('displays official vs gemini divergence text alongside radio choices', () => {
    const compFixture = TestBed.createComponent(HostComponent);
    compFixture.componentInstance.proposal.comparison!.divergences = ['location: oficial: Interlagos | gemini: Guarulhos'];
    compFixture.detectChanges();
    const divText = compFixture.nativeElement.querySelector('.divergence')?.textContent;
    expect(divText).toContain('oficial: Interlagos | gemini: Guarulhos');
  });
});
