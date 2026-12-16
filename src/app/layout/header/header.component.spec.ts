import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('lists the main sections as text links including Mapa', () => {
    const labels = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.menu a .label')).map(el => el.textContent?.trim());
    expect(labels).toEqual(['Início', 'Calendário', 'Categorias', 'Corridas', 'Circuitos', 'Mapa']);
  });

  it('names the search and theme buttons for screen readers', () => {
    const tools = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.tools .tool')).map(el => el.getAttribute('aria-label'));
    expect(tools[0]).toBe('Buscar corridas');
    expect(tools[1]).toMatch(/^Ativar modo (claro|escuro)$/);
  });
});
