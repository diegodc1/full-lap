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
  const previewValue = (label: string) =>
    [...el().querySelectorAll('app-snapshot-diff .diff-row')]
      .find(r => r.querySelector('.label')?.textContent?.trim() === label)
      ?.querySelector('.after')?.textContent?.trim();
  const radio = (label: string, source: number) =>
    [...el().querySelectorAll('.compare .row')]
      .find(r => r.querySelector('.label')?.textContent?.includes(label))!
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
    expect(previewValue('Corrida')).toBe('12/04 13:00');
    click(radio('Corrida', 1));
    expect(previewValue('Corrida')).toBe('12/04 14:00');
    expect(fixture.componentInstance.choice().fields).toEqual({ 'session:RACE#1': 'b' });
  });

  it('follows "Usar esta fonte inteira"', () => {
    click(el().querySelectorAll<HTMLButtonElement>('.source button')[1]);
    expect(previewValue('Datas')).toBe('11/04 a 12/04/2026');
    expect(previewValue('Treino Livre 2')).toBe('11/04 12:00');
    expect(previewValue('Corrida')).toBe('12/04 14:00');
  });
});
