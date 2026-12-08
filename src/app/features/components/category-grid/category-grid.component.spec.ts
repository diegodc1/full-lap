import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { CategoryGridComponent } from './category-grid.component';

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
});
