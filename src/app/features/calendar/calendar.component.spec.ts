import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { CalendarComponent } from './calendar.component';

describe('CalendarComponent category image resolution', () => {
  it('uses category.imageUrl for calendar thumbnails and falls back cleanly', async () => {
    await TestBed.configureTestingModule({
      imports: [CalendarComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(CalendarComponent);
    fixture.detectChanges();

    http.expectOne(`${environment.apiUrl}/categories`).flush([
      {
        id: '1',
        name: 'Turismo Nacional',
        country: 'Brasil',
        categoryShort: 'TURISMO_NACIONAL',
        type: 'CAR',
        imageUrl: '/api/uploads/tn.jpg',
      },
    ]);
    http.match(req => req.url.includes('/events/week/group/')).forEach(req => req.flush([]));

    expect(fixture.componentInstance.categoryImageUrl('TURISMO_NACIONAL')).toBe('/api/uploads/tn.jpg');
    expect(fixture.componentInstance.categoryImageUrl('WEC')).toBeUndefined();
    http.verify();
  });

  it('shows the weeks of the month once they arrive and loads the next month on demand', () => {
    spyOn(window, 'scrollTo');
    TestBed.configureTestingModule({
      imports: [CalendarComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(CalendarComponent);
    const el: HTMLElement = fixture.nativeElement;
    const week = (name: string) => ({
      dateInic: '2026-12-14', dateFinal: '2026-12-20',
      events: [{ slug: 'x', name, categoryName: 'Stock Car', categoryShort: 'STOCK_CAR', dateInitial: '2026-12-18', dateFinal: '2026-12-20' }],
    });
    const answerMonth = (name: string) => {
      http.expectOne(req => req.url.includes('/events/week/group/')).flush([week(name)]);
      fixture.detectChanges();
    };
    fixture.detectChanges();
    http.match(req => req.url.includes('/categories')).forEach(req => req.flush([]));

    answerMonth('Final de Interlagos');
    expect(el.querySelector('.event .name')?.textContent).toContain('Final de Interlagos');

    el.querySelector<HTMLButtonElement>('button[aria-label="Próximo mês"]')!.click();
    fixture.detectChanges();
    expect(el.querySelector('.fl-skeleton')).not.toBeNull();
    answerMonth('Abertura');
    expect(el.querySelector('.event .name')?.textContent).toContain('Abertura');
    http.verify();
  });
});
