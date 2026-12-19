import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { CardWatchComponent } from './card-watch.component';

describe('CardWatchComponent', () => {
  let component: CardWatchComponent;
  let fixture: ComponentFixture<CardWatchComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardWatchComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CardWatchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  const render = (type: string, url: string, live: boolean) => {
    fixture.componentRef.setInput('watchTitle', 'F1 TV');
    fixture.componentRef.setInput('watchColor', '#ff0000');
    fixture.componentRef.setInput('type', type);
    fixture.componentRef.setInput('url', url);
    fixture.componentRef.setInput('live', live);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('a')!;
  };

  it('opens the exact link of the live', () => {
    const link = render('YOUTUBE', 'https://www.youtube.com/watch?v=abc', true);
    expect(link.getAttribute('href')).toBe('https://www.youtube.com/watch?v=abc');
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('keeps a TV channel without a live link as plain text', () => {
    expect(render('TV', 'https://band.com.br/', false).getAttribute('aria-disabled')).toBe('true');
  });

  it('links a TV channel when the session has a live link', () => {
    expect(render('TV', 'https://band.com.br/ao-vivo', true).getAttribute('aria-disabled')).toBe('false');
  });
});
