import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FeaturedRaceComponent } from './featured-race.component';

describe('FeaturedRaceComponent', () => {
  it('shows the next session with a countdown and links to the race', () => {
    TestBed.configureTestingModule({ imports: [FeaturedRaceComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(FeaturedRaceComponent);
    const inTwoHours = new Date(Date.now() + 2 * 3600 * 1000 + 5000).toISOString();
    Object.entries({ session: 'Corrida', race: 'GP de Abu Dhabi', category: 'Fórmula 1', categoryShort: 'FORMULA1', slug: 'gp-abu-dhabi', datetime: inTwoHours })
      .forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('a.card') as HTMLAnchorElement;
    expect(card.getAttribute('href')).toBe('/race/gp-abu-dhabi');
    expect(card.querySelector('.countdown')?.textContent).toMatch(/^em 2h 0m \d+s$/);
    fixture.destroy();
  });
});
