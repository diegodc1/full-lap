import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RaceMapComponent } from './race-map.component';

describe('RaceMapComponent', () => {
  let fixture: ComponentFixture<RaceMapComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RaceMapComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RaceMapComponent);
    fixture.detectChanges();
  });

  it('renders nothing when coordinates are missing or invalid', () => {
    fixture.componentRef.setInput('latitude', null);
    fixture.componentRef.setInput('longitude', -46.6997);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.race-map')).toBeNull();
  });

  it('renders the mini map section and Google Maps link when coordinates exist', () => {
    fixture.componentRef.setInput('latitude', -23.7036);
    fixture.componentRef.setInput('longitude', -46.6997);
    fixture.componentRef.setInput('place', 'São Paulo, Brasil');
    fixture.detectChanges();

    const section = fixture.nativeElement.querySelector('.race-map') as HTMLElement;
    expect(section).not.toBeNull();
    const link = section.querySelector('a') as HTMLAnchorElement;
    expect(link.textContent).toContain('Abrir no Google Maps');
    expect(link.href).toBe('https://www.google.com/maps/search/?api=1&query=-23.7036,-46.6997');
  });

  it('shows approximate location hint when approximate is true', () => {
    fixture.componentRef.setInput('latitude', -15.7939);
    fixture.componentRef.setInput('longitude', -47.8828);
    fixture.componentRef.setInput('approximate', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.approx-tag')?.textContent).toContain('Local aproximado');
  });
});
