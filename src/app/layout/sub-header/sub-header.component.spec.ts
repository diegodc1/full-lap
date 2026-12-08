import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import {
  CategoryOption,
  SubHeaderComponent,
  splitVisibleCategories,
} from './sub-header.component';
import { environment } from '../../../environments/environment';
import { Category } from '../../models/category.model';

describe('splitVisibleCategories', () => {
  const opts = (labels: string[]): CategoryOption[] =>
    labels.map(label => ({ label, value: label.toUpperCase().replace(/\s+/g, '_') }));

  it('uses 100% of the container width when all categories fit without overflow', () => {
    const items = opts(['Fórmula 1', 'Stock Car', 'Indy']);
    const result = splitVisibleCategories(items, [100, 100, 100], 300, 150);

    expect(result.visible).toEqual(items);
    expect(result.overflow).toEqual([]);
  });

  it('maximizes visible categories inside 100% minus overflow button width and preserves order', () => {
    const items = opts(['A', 'B', 'C', 'D', 'E']);
    // Total = 460 > 400 -> reserve 140 for "Mais categorias" => 260 available => A(90)+B(90)+C(80)=260 fit, D+E overflow
    const result = splitVisibleCategories(items, [90, 90, 80, 120, 40], 400, 140);

    expect(result.visible.map(c => c.label)).toEqual(['A', 'B', 'C']);
    expect(result.overflow.map(c => c.label)).toEqual(['D', 'E']);
  });

  it('does not pull a smaller later item ahead of an item that overflows', () => {
    const items = opts(['Fórmula 1', 'Turismo Nacional', 'WEC']);
    // Total = 310 > 300; budget with overflow(120) = 180 -> F1(100) fits; Turismo Nacional(160) exceeds 180; WEC(50) stays in overflow
    const result = splitVisibleCategories(items, [100, 160, 50], 300, 120);

    expect(result.visible.map(c => c.label)).toEqual(['Fórmula 1']);
    expect(result.overflow.map(c => c.label)).toEqual(['Turismo Nacional', 'WEC']);
  });

  it('handles empty input and narrow or zero container widths', () => {
    expect(splitVisibleCategories([], [], 500, 140)).toEqual({ visible: [], overflow: [] });

    const items = opts(['Fórmula 1', 'Stock Car']);
    expect(splitVisibleCategories(items, [120, 120], 0, 140)).toEqual({
      visible: [],
      overflow: items,
    });
    expect(splitVisibleCategories(items, [120, 120], 200, 140)).toEqual({
      visible: [],
      overflow: items,
    });
  });

  it('respects non-zero flex gaps between chips', () => {
    const items = opts(['A', 'B', 'C']);
    // Exact fit: 100 + 10 + 100 + 10 + 100 = 320
    expect(splitVisibleCategories(items, [100, 100, 100], 320, 140, 10).overflow).toEqual([]);
    // 1px short of 320 triggers overflow: budget = 319 - 140 - 10 = 169 -> only A(100) fits (A + 10 + B = 210 > 169)
    const tight = splitVisibleCategories(items, [100, 100, 100], 319, 140, 10);
    expect(tight.visible.map(c => c.label)).toEqual(['A']);
    expect(tight.overflow.map(c => c.label)).toEqual(['B', 'C']);
  });
});

describe('SubHeaderComponent', () => {
  let fixture: ComponentFixture<SubHeaderComponent>;
  let component: SubHeaderComponent;
  let httpMock: HttpTestingController;

  const mockCategories: Category[] = [
    { id: '1', name: 'Fórmula 1', categoryShort: 'FORMULA1', country: 'Global', type: 'CAR', color: '#E10600' },
    { id: '2', name: 'Stock Car', categoryShort: 'STOCK_CAR', country: 'Brasil', type: 'CAR', color: '#FF6600' },
    { id: '3', name: 'Porsche Cup', categoryShort: 'PORSCHE_CUP', country: 'Brasil', type: 'CAR', color: '#B5001A' },
    { id: '4', name: 'Turismo Nacional', categoryShort: 'TURISMO_NACIONAL', country: 'Brasil', type: 'CAR', color: '#1B5E20' },
    { id: '5', name: 'WEC', categoryShort: 'WEC', country: 'Global', type: 'CAR', color: '#003399' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubHeaderComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations()],
    }).compileComponents();

    fixture = TestBed.createComponent(SubHeaderComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function mockMeasuredRects(containerWidth: number, chipWidths: number[], overflowWidth = 150) {
    const navEl = component.categoriesContainer!.nativeElement;
    spyOn(navEl, 'getBoundingClientRect').and.returnValue(new DOMRect(0, 0, containerWidth, 44));

    const chips = component.measureChips!.toArray();
    chips.forEach((ref, i) => {
      spyOn(ref.nativeElement, 'getBoundingClientRect').and.returnValue(
        new DOMRect(0, 0, chipWidths[i] ?? 100, 44)
      );
    });

    spyOn(component.measureOverflow!.nativeElement, 'getBoundingClientRect').and.returnValue(
      new DOMRect(0, 0, overflowWidth, 44)
    );
  }

  it('recalculates visible and overflow categories from real measured chip widths on load and resize', fakeAsync(() => {
    const innerWidthSpy = spyOnProperty(window, 'innerWidth', 'get').and.returnValue(1280);

    fixture.detectChanges();
    const req = httpMock.expectOne(`${environment.apiUrl}/categories`);
    req.flush(mockCategories);
    fixture.detectChanges();
    tick();

    // Narrow container (400px): chips [100, 100, 110, 160, 70], overflow 150 => budget 250 => 2 chips fit
    mockMeasuredRects(400, [100, 100, 110, 160, 70], 150);
    component.calculateVisibleCategories();
    expect(component.visibleCategories.map(c => c.value)).toEqual(['FORMULA1', 'STOCK_CAR']);
    expect(component.overflowCategories.map(c => c.value)).toEqual([
      'PORSCHE_CUP',
      'TURISMO_NACIONAL',
      'WEC',
    ]);

    // Widen container to 540px: all chips total 540px -> 100% fits, zero overflow
    const navEl = component.categoriesContainer!.nativeElement;
    (navEl.getBoundingClientRect as jasmine.Spy).and.returnValue(new DOMRect(0, 0, 540, 44));
    component.onResize();
    expect(component.visibleCategories.map(c => c.value)).toEqual([
      'FORMULA1',
      'STOCK_CAR',
      'PORSCHE_CUP',
      'TURISMO_NACIONAL',
      'WEC',
    ]);
    expect(component.overflowCategories).toEqual([]);

    // Tablet width (768px) still uses desktop overflow fitting rather than mobile scroll
    innerWidthSpy.and.returnValue(768);
    (navEl.getBoundingClientRect as jasmine.Spy).and.returnValue(new DOMRect(0, 0, 400, 44));
    component.onResize();
    expect(component.visibleCategories.map(c => c.value)).toEqual(['FORMULA1', 'STOCK_CAR']);
    expect(component.overflowCategories.map(c => c.value)).toEqual([
      'PORSCHE_CUP',
      'TURISMO_NACIONAL',
      'WEC',
    ]);

    // Phone breakpoint (<= 767px): keeps horizontal scroll with all categories visible and no overflow menu
    innerWidthSpy.and.returnValue(767);
    component.onResize();
    expect(component.visibleCategories.map(c => c.value)).toEqual([
      'FORMULA1',
      'STOCK_CAR',
      'PORSCHE_CUP',
      'TURISMO_NACIONAL',
      'WEC',
    ]);
    expect(component.overflowCategories).toEqual([]);
  }));

  it('opens the overflow dropdown unclipped and lists all overflow categories', fakeAsync(() => {
    spyOnProperty(window, 'innerWidth', 'get').and.returnValue(1366);
    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate');

    fixture.detectChanges();
    const req = httpMock.expectOne(`${environment.apiUrl}/categories`);
    req.flush(mockCategories);
    fixture.detectChanges();
    tick();

    mockMeasuredRects(400, [100, 100, 110, 160, 70], 150);
    component.calculateVisibleCategories();
    fixture.detectChanges();

    const navEl = component.categoriesContainer!.nativeElement;
    expect(getComputedStyle(navEl).overflow).not.toBe('hidden');
    expect(getComputedStyle(navEl).overflowY).not.toBe('hidden');

    const toggle = fixture.nativeElement.querySelector('.categories-nav .dropdown-toggle') as HTMLButtonElement;
    expect(toggle).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.dropdown-menu')).toBeNull();

    toggle.click();
    fixture.detectChanges();

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const menu = fixture.nativeElement.querySelector('.dropdown-menu') as HTMLElement;
    expect(menu).toBeTruthy();

    const menuItems = Array.from<HTMLButtonElement>(menu.querySelectorAll('.dropdown-item'));
    expect(menuItems.map(el => el.textContent?.trim())).toEqual([
      'Porsche Cup',
      'Turismo Nacional',
      'WEC',
    ]);

    menuItems[1].click();
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/categories', 'TURISMO_NACIONAL']);
    expect(fixture.nativeElement.querySelector('.dropdown-menu')).toBeNull();
  }));
});
