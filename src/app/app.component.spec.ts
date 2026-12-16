import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideServiceWorker } from '@angular/service-worker';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideServiceWorker('ngsw-worker.js', { enabled: false })]
    }).compileComponents();
  });

  it('shows the menu, the categories and the footer around the page', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const menu = [...page.querySelectorAll('nav[aria-label="Menu principal"] .label')].map(a => a.textContent);
    expect(menu).toEqual(['Início', 'Calendário', 'Categorias', 'Corridas', 'Circuitos', 'Mapa']);
    expect(page.querySelector('button[aria-label="Ativar modo escuro"]')).toBeTruthy();
    expect(page.querySelector('nav[aria-label="Categorias"]')).toBeTruthy();
    expect(page.querySelector('footer')?.textContent).toContain(`© ${new Date().getFullYear()} Fullap`);
  });
});
