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
});
