import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { CardRaceWeekComponent } from './card-race-week.component';

describe('CardRaceWeekComponent', () => {
  let component: CardRaceWeekComponent;
  let fixture: ComponentFixture<CardRaceWeekComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardRaceWeekComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CardRaceWeekComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('leaves out the time and the flag when they are unknown', () => {
    component.cardCircuit = 'Interlagos';
    component.cardTime = '';
    component.cardCountryFlagCode = '';
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-country-flag img')).toBeNull();
    expect(el.querySelector('.meta')?.textContent).not.toContain('Brasília');
  });

  it('shows the time and the flag when known', () => {
    fixture.componentRef.setInput('cardTime', '14:00');
    fixture.componentRef.setInput('cardCountryFlagCode', 'br');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-country-flag img')?.getAttribute('src')).toBe('https://flagcdn.com/w40/br.png');
    expect(el.querySelector('.meta')?.textContent).toContain('14:00 (horário de Brasília)');
  });

  it('marks the card with the category colour only when there is one', () => {
    const card = (): HTMLElement => fixture.nativeElement.querySelector('.race-card');
    expect(card().classList).not.toContain('with-color');
    fixture.componentRef.setInput('cardCategoryColor', '#E10600');
    fixture.detectChanges();
    expect(card().classList).toContain('with-color');
    expect(card().style.getPropertyValue('--category-color')).toBe('#E10600');
  });
});
