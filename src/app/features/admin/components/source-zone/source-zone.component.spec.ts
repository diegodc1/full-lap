import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { zoneProposal } from '../../testing/source-proposal';
import { SourceZoneComponent } from './source-zone.component';

@Component({
  standalone: true,
  imports: [SourceZoneComponent],
  template: `<app-source-zone [zone]="zone" [sessions]="sessions" [selected]="selected()" (pick)="selected.set($event)" />`,
})
class HostComponent {
  zone = zoneProposal('UNCERTAIN').after!.sourceZone!;
  sessions = zoneProposal('UNCERTAIN').after!.sessions;
  readonly selected = signal<string | null>(null);
}

describe('SourceZoneComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent!.replace(/\s+/g, ' ');

  async function render(certainty: 'CONFIRMED' | 'UNCERTAIN') {
    await TestBed.configureTestingModule({ imports: [HostComponent, NoopAnimationsModule] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.zone = zoneProposal(certainty).after!.sourceZone!;
    fixture.detectChanges();
  }

  it('shows only the zone when it is confirmed', async () => {
    await render('CONFIRMED');
    expect(text()).toContain('Fuso da fonte: Asia/Bangkok');
    expect(text()).not.toContain('não confirmado');
    expect(el().querySelector('p-select')).toBeNull();
  });

  it('shows the guess as not confirmed with a picker when it is uncertain', async () => {
    await render('UNCERTAIN');
    expect(text()).toContain('Fuso da fonte: Asia/Bangkok (não confirmado)');
    expect(el().querySelector('p-select')).not.toBeNull();
  });

  it('previews the sessions in Brasília for the guess', async () => {
    await render('UNCERTAIN');
    expect(text()).toContain('05/03 12:00 → 05/03 02:00');
    expect(text()).toContain('07/03 15:00 → 07/03 05:00');
  });

  it('previews the sessions again after another zone is picked', async () => {
    await render('UNCERTAIN');
    fixture.componentInstance.selected.set('UTC');
    fixture.detectChanges();
    expect(text()).toContain('07/03 15:00 → 07/03 12:00');
  });
});
