import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
  });

  it('shows the menu, the categories and the footer around the page', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const menu = [...page.querySelectorAll('nav[aria-label="Menu principal"] a')].map(a => a.textContent?.trim());
    expect(menu).toEqual(['homePágina Inicial', 'calendar_monthCalendário']);
    expect(page.querySelector('nav[aria-label="Categorias"]')).toBeTruthy();
    expect(page.querySelector('footer')?.textContent).toContain(`© ${new Date().getFullYear()} Fullap`);
  });
});
