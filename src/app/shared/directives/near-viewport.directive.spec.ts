import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NearViewportDirective } from './near-viewport.directive';

@Component({
  standalone: true,
  imports: [NearViewportDirective],
  template: `
    <div [style.height.px]="spacer()"></div>
    <span appNearViewport (nearViewport)="hits = hits + 1">fim</span>
  `,
})
class HostComponent {
  readonly spacer = signal(0);
  hits = 0;
}

const frames = (count: number) =>
  new Promise<void>(resolve => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : resolve());
    step(count);
  });

describe('NearViewportDirective', () => {
  const render = (spacer: number) => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.spacer.set(spacer);
    fixture.autoDetectChanges();
    return fixture;
  };

  it('fires when the element is on screen', async () => {
    const fixture = render(0);
    await frames(5);
    expect(fixture.componentInstance.hits).toBeGreaterThan(0);
    fixture.destroy();
  });

  it('stays quiet while the element is far below the screen', async () => {
    const fixture = render(window.innerHeight + 5000);
    await frames(5);
    expect(fixture.componentInstance.hits).toBe(0);
    fixture.destroy();
  });
});
