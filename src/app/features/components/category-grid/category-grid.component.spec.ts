import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { CategoryGridComponent, countGridColumns } from './category-grid.component';

describe('CategoryGridComponent', () => {
  let fixture: ComponentFixture<CategoryGridComponent>;
  let backend: HttpTestingController;
  const url = `${environment.apiUrl}/categories`;
  const category = (name: string, key: string) => ({ id: key, name, categoryShort: key, country: 'Brasil', type: 'CAR' });
  const page = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CategoryGridComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CategoryGridComponent);
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('shows placeholders while loading', () => {
    expect(page().querySelector('[aria-busy="true"]')).toBeTruthy();
    backend.expectOne(url).flush([]);
  });

  it('shows one card per category, in the API order, linking to its page', () => {
    backend.expectOne(url).flush([category('Stock Car', 'STOCK_CAR'), category('Turismo Nacional', 'TURISMO_NACIONAL')]);
    fixture.detectChanges();
    const links = Array.from(page().querySelectorAll('a')).map(a => a.getAttribute('href'));
    expect(links).toEqual(['/categories/STOCK_CAR', '/categories/TURISMO_NACIONAL']);
    expect(page().textContent).toContain('Stock Car');
  });

  it('shows an error with a retry button', () => {
    backend.expectOne(url).flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(page().querySelector('[role="alert"]')?.textContent).toContain('Não foi possível carregar as categorias');
    page().querySelector('button')!.click();
    backend.expectOne(url).flush([category('Stock Car', 'STOCK_CAR')]);
    fixture.detectChanges();
    expect(page().querySelectorAll('app-card-category').length).toBe(1);
  });

  it('says so when there is no category', () => {
    backend.expectOne(url).flush([]);
    fixture.detectChanges();
    expect(page().textContent).toContain('Nenhuma categoria disponível');
  });

  describe('with a row limit', () => {
    const many = Array.from({ length: 30 }, (_, i) => category(`Cat ${i}`, `C${i}`));
    const cards = () => page().querySelectorAll('app-card-category').length;

    beforeEach(() => {
      fixture.componentRef.setInput('maxRows', 2);
      backend.expectOne(url).flush(many);
      fixture.detectChanges();
    });

    it('shows only whole rows: columns times rows, never a partial row', () => {
      for (const width of ['1200px', '800px', '380px']) {
        page().style.width = width;
        fixture.componentInstance.measure();
        fixture.detectChanges();
        const columns = countGridColumns(getComputedStyle(page().querySelector('.grid')!).gridTemplateColumns);
        expect(fixture.componentInstance.columns()).toBe(columns);
        expect(cards()).toBe(Math.min(30, columns * 2));
      }
    });

    it('shows no card before the columns are measured', () => {
      fixture.componentInstance.columns.set(0);
      fixture.detectChanges();
      expect(cards()).toBe(0);
      expect(page().querySelector('.grid')).toBeTruthy();
    });

    it('keeps the API order', () => {
      fixture.componentInstance.columns.set(3);
      fixture.detectChanges();
      const links = Array.from(page().querySelectorAll('a')).map(a => a.getAttribute('href'));
      expect(links).toEqual(many.slice(0, 6).map(c => `/categories/${c.categoryShort}`));
    });

    it('shows every category when there is no limit', () => {
      fixture.componentRef.setInput('maxRows', null);
      fixture.detectChanges();
      expect(cards()).toBe(30);
    });

    it('shows them all when two rows hold every category', () => {
      fixture.componentInstance.columns.set(20);
      fixture.detectChanges();
      expect(cards()).toBe(30);
    });
  });
});

describe('countGridColumns', () => {
  it('counts the tracks of a computed template', () => {
    expect(countGridColumns('176px 176px 176px')).toBe(3);
    expect(countGridColumns('  ')).toBe(0);
    expect(countGridColumns('none')).toBe(0);
  });
});
