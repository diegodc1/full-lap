import { afterNextRender, DestroyRef, Directive, ElementRef, inject, Injector, output } from '@angular/core';

/** How far below the screen the element may still be when `nearViewport` fires, so the next part is ready before the user gets there. */
const MARGIN = '600px';

/**
 * Fires `nearViewport` while the element is on screen or close to it. After each event it looks again,
 * so a list that grew but still leaves the element in view keeps growing.
 */
@Directive({
  selector: '[appNearViewport]',
  standalone: true,
})
export class NearViewportDirective {
  readonly nearViewport = output<void>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private observer?: IntersectionObserver;

  constructor() {
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      this.observer = new IntersectionObserver(entries => this.onChange(entries), { rootMargin: MARGIN });
      this.observer.observe(this.element);
    });
    inject(DestroyRef).onDestroy(() => this.observer?.disconnect());
  }

  private onChange(entries: IntersectionObserverEntry[]): void {
    if (!entries.some(entry => entry.isIntersecting)) return;
    this.nearViewport.emit();
    afterNextRender(() => this.lookAgain(), { injector: this.injector });
  }

  /** Observing again reports the current position even when it did not change. */
  private lookAgain(): void {
    this.observer?.unobserve(this.element);
    this.observer?.observe(this.element);
  }
}
