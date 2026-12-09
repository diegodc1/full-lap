import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SearchFieldComponent } from './search-field.component';

describe('SearchFieldComponent', () => {
  let fixture: ComponentFixture<SearchFieldComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(SearchFieldComponent);
    fixture.componentRef.setInput('label', 'Buscar circuito');
    fixture.detectChanges();
  });

  it('names the field and passes what is typed out', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(input.getAttribute('aria-label')).toBe('Buscar circuito');
    input.value = 'monza';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.value()).toBe('monza');
  });

  it('shows a shorter placeholder while the accessible name keeps the full hint', () => {
    fixture.componentRef.setInput('label', 'Buscar circuito por nome, cidade ou país');
    fixture.componentRef.setInput('placeholder', 'Buscar circuito');
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(input.placeholder).toBe('Buscar circuito');
    expect(input.getAttribute('aria-label')).toBe('Buscar circuito por nome, cidade ou país');
  });
});
