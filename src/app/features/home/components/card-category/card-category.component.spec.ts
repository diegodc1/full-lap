import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../../../environments/environment';
import { CardCategoryComponent } from './card-category.component';

describe('CardCategoryComponent', () => {
  let fixture: ComponentFixture<CardCategoryComponent>;
  const apiOrigin = new URL(environment.apiUrl).origin;

  const render = (key: string, imageUrl: string | null) => {
    fixture = TestBed.createComponent(CardCategoryComponent);
    fixture.componentRef.setInput('name', 'Turismo Nacional');
    fixture.componentRef.setInput('categoryKey', key);
    fixture.componentRef.setInput('imageUrl', imageUrl);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('img') as HTMLImageElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardCategoryComponent],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('shows the photo the admin uploaded (https or relative /api)', () => {
    expect(render('TURISMO_NACIONAL', 'https://cdn.example.com/tn.jpg').getAttribute('src')).toBe('https://cdn.example.com/tn.jpg');
    expect(render('TURISMO_NACIONAL', '/api/uploads/tn.jpg').getAttribute('src')).toBe(`${apiOrigin}/api/uploads/tn.jpg`);
  });

  it('falls back to the bundled photo of the key', () => {
    const img = render('STOCK_CAR', null);
    expect(img.getAttribute('src')).toBe('assets/categories/stock-car/stock-car-1-960.webp');
    expect(img.getAttribute('srcset')).toContain('assets/categories/stock-car/stock-car-1-480.webp 480w');
  });

  it('does not offer bundled sizes over the admin photo', () => {
    expect(render('STOCK_CAR', 'https://cdn.example.com/sc.jpg').hasAttribute('srcset')).toBeFalse();
  });

  it('falls back to the generic photo for a new key', () => {
    expect(render('TURISMO_NACIONAL', null).getAttribute('src')).toBe('assets/categories/generic.svg');
  });

  it('links to the category page', () => {
    render('TURISMO_NACIONAL', null);
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/categories/TURISMO_NACIONAL');
  });
});
