import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FlMapComponent } from './fl-map.component';

describe('FlMapComponent', () => {
  let component: FlMapComponent;
  let fixture: ComponentFixture<FlMapComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FlMapComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(FlMapComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and expose the map region with accessible label', () => {
    expect(component).toBeTruthy();
    const region = fixture.nativeElement.querySelector('[role="region"]');
    expect(region?.getAttribute('aria-label')).toBe('Mapa interativo');
  });

  it('switches the OpenFreeMap style URL cleanly when theme or detail kind changes', () => {
    expect(component.styleUrl()).toContain('positron');
    fixture.componentRef.setInput('mapStyleKind', 'detail');
    fixture.detectChanges();
    expect(component.styleUrl()).toContain('liberty');
  });
});
