import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, RouterLink } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../environments/environment';
import { CategoryImagePipe, CategoryImageSrcsetPipe } from '../../shared/pipes/category-image.pipe';
import { SourceCreditComponent } from '../../shared/ui/source-credit/source-credit.component';
import { CategoriesComponent } from './categories.component';

describe('CategoriesComponent', () => {
  let backend: HttpTestingController;
  const stockCar = {
    id: 's', name: 'Stock Car', categoryShort: 'STOCK_CAR', country: 'Brasil', type: 'CAR',
    officialUrls: ['https://www.stockcar.com.br/calendario'],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'categories/:key', component: CategoriesComponent }])
      ]
    });
    TestBed.overrideComponent(CategoriesComponent, {
      set: { imports: [CommonModule, CategoryImagePipe, CategoryImageSrcsetPipe, RouterLink, SourceCreditComponent], schemas: [NO_ERRORS_SCHEMA] }
    });
    backend = TestBed.inject(HttpTestingController);
    spyOn(window, 'scrollTo');
  });

  const open = async (url: string) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    backend.match(r => r.url.includes('/news/')).forEach(r => r.flush([]));
    backend.match(`${environment.apiUrl}/categories`).forEach(r => r.flush([stockCar]));
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  };

  it('opens the category named in the link', async () => {
    const page = await open('/categories/STOCK_CAR');
    expect(page.querySelector('h1')?.textContent).toContain('Stock Car');
    expect(page.querySelector('a.back')?.getAttribute('href')).toBe('/categories');
  });

  it('says when the link names a category that is not public', async () => {
    const page = await open('/categories/NOPE');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Categoria não encontrada');
    expect(page.querySelector('h1')).toBeNull();
  });

  it('credits the official site under the calendar', async () => {
    const link = (await open('/categories/STOCK_CAR')).querySelector<HTMLAnchorElement>('.credit a');
    expect(link?.textContent).toBe('stockcar.com.br');
    expect(link?.getAttribute('href')).toBe('https://www.stockcar.com.br');
    expect(link?.target).toBe('_blank');
    expect(link?.rel).toBe('noopener');
  });
});
