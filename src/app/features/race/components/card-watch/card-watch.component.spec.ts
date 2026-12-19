import { TestBed } from '@angular/core/testing';
import { CardWatchComponent } from './card-watch.component';

describe('CardWatchComponent', () => {
  const render = (type: string, url: string) => {
    const fixture = TestBed.createComponent(CardWatchComponent);
    fixture.componentRef.setInput('watchTitle', 'F1 TV');
    fixture.componentRef.setInput('type', type);
    fixture.componentRef.setInput('url', url);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('a')!;
  };

  it('opens the link in a new tab', () => {
    const link = render('YOUTUBE', 'https://www.youtube.com/watch?v=abc');
    expect(link.getAttribute('href')).toBe('https://www.youtube.com/watch?v=abc');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener');
  });

  it('links a TV channel to its address', () => {
    expect(render('TV', 'https://band.com.br/').getAttribute('aria-disabled')).toBe('false');
  });

  it('keeps a channel without an address as plain text', () => {
    const link = render('TV', '');
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.hasAttribute('href')).toBeFalse();
  });
});
