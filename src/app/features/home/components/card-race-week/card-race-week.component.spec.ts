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
});
