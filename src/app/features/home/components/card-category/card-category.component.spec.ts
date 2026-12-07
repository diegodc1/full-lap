import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CardCategoryComponent } from './card-category.component';

describe('CardCategoryComponent', () => {
  let fixture: ComponentFixture<CardCategoryComponent>;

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

  it('shows the photo the admin uploaded', () => {
    expect(render('TURISMO_NACIONAL', 'https://cdn.example.com/tn.jpg').getAttribute('src')).toBe('https://cdn.example.com/tn.jpg');
  });

  it('falls back to the bundled photo of the key', () => {
    expect(render('STOCK_CAR', null).getAttribute('src')).toBe('assets/categories/stock-car/stock-car-1.jpg');
  });

  it('falls back to the generic photo for a new key', () => {
    expect(render('TURISMO_NACIONAL', null).getAttribute('src')).toBe('assets/categories/generic.svg');
  });

  it('links to the category page', () => {
    render('TURISMO_NACIONAL', null);
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/categories?categoria=TURISMO_NACIONAL');
  });
});
