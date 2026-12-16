import { DeferBlockState, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { HomeComponent } from './home.component';
import { raceWeekEvent } from './testing/race-week-event';

describe('HomeComponent', () => {
  it('shows the week races, the next session and the news once they arrive', async () => {
    spyOn(window, 'scrollTo');
    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(HomeComponent);
    const el: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    expect(el.querySelector('.race-grid[aria-busy]')).not.toBeNull();

    const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
    http.expectOne(req => req.url.includes('/events/week/')).flush([raceWeekEvent('GP de São Paulo', tomorrow)]);
    http.expectOne(req => req.url.includes('/news')).flush([
      { title: 'Notícia', summary: '', imageUrl: '', link: 'https://example.com', source: 'x', category: 'F1' },
    ]);
    http.match(req => req.url.includes('/categories')).forEach(req => req.flush([]));
    fixture.detectChanges();

    expect(el.querySelector('.race-grid[aria-busy]')).toBeNull();
    expect(el.querySelector('app-card-race-week .name')?.textContent).toContain('GP de São Paulo');
    expect(el.querySelector('app-featured-race')).not.toBeNull();
    expect(el.querySelectorAll('app-news-card').length).withContext('news below the fold wait for the viewport').toBe(0);

    const [news] = await fixture.getDeferBlocks();
    await news.render(DeferBlockState.Complete);
    expect(el.querySelectorAll('app-news-card').length).toBe(1);
    fixture.destroy();
  });
});
