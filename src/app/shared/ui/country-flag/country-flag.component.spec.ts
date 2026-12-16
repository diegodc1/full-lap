import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CountryFlagComponent } from './country-flag.component';

describe('CountryFlagComponent', () => {
  let fixture: ComponentFixture<CountryFlagComponent>;

  const render = (code: string | null | undefined): HTMLImageElement | null => {
    fixture = TestBed.createComponent(CountryFlagComponent);
    fixture.componentRef.setInput('code', code);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('img');
  };

  beforeEach(() => TestBed.configureTestingModule({ imports: [CountryFlagComponent] }));

  it('shows the flag of a two-letter code', () => {
    expect(render('AR')?.getAttribute('src')).toBe('https://flagcdn.com/w40/ar.png');
  });

  it('offers sharper copies for high density screens, sized to the box', () => {
    const img = render('au')!;
    expect(img.getAttribute('srcset')).toBe(
      'https://flagcdn.com/w40/au.png 40w, https://flagcdn.com/w80/au.png 80w, https://flagcdn.com/w160/au.png 160w',
    );
    expect(img.getAttribute('sizes')).toBe('24px');
    expect(getComputedStyle(img).objectFit).toBe('contain');
  });

  it('renders nothing for a missing or invalid code', () => {
    expect(render(null)).toBeNull();
    expect(render('')).toBeNull();
    expect(render('undefined')).toBeNull();
    expect(render('a/../x')).toBeNull();
  });

  it('hides the image when it fails to load', () => {
    const img = render('br')!;
    img.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });
});
