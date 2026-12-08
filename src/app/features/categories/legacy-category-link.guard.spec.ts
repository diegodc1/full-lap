import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { legacyCategoryLinkGuard } from './legacy-category-link.guard';

@Component({ template: '' })
class BlankComponent {}

describe('legacyCategoryLinkGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([
        { path: 'categories', canActivate: [legacyCategoryLinkGuard], component: BlankComponent },
        { path: 'categories/:key', component: BlankComponent }
      ])]
    });
  });

  it('sends an old ?categoria= link to the category page', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/categories?categoria=STOCK_CAR');
    expect(TestBed.inject(Router).url).toBe('/categories/STOCK_CAR');
  });

  it('keeps /categories on the grid', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/categories');
    expect(TestBed.inject(Router).url).toBe('/categories');
  });
});
