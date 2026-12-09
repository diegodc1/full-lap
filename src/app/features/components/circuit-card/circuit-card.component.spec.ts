import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Circuit } from '../../../models/circuit.model';
import { CircuitCardComponent } from './circuit-card.component';

const BASE: Circuit = {
  name: 'Interlagos', slug: 'interlagos', description: 'Autódromo José Carlos Pace', length: 4.3, yearInauguration: 1940,
  qtdCurves: 15, country: 'Brasil', city: 'São Paulo', pathImage: '/circuits/interlagos.png',
};
const PHOTO = { photoUrl: 'https://cdn.example.com/p.webp', photoCredit: 'Jane Doe', photoLicense: 'CC BY-SA 4.0',
  photoSourceUrl: 'https://commons.wikimedia.org/x' };

describe('CircuitCardComponent', () => {
  let fixture: ComponentFixture<CircuitCardComponent>;
  const el = (): HTMLElement => fixture.nativeElement;
  const render = (circuit: Circuit) => {
    fixture.componentRef.setInput('circuit', circuit);
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CircuitCardComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(CircuitCardComponent);
  });

  it('links to the circuit page with its name and place', () => {
    render(BASE);
    expect(el().querySelector('a')?.getAttribute('href')).toBe('/circuits/interlagos');
    expect(el().querySelector('.name')?.textContent).toBe('Autódromo José Carlos Pace');
    expect(el().querySelector('.place')?.textContent).toContain('São Paulo, Brasil');
  });

  it('shows the photo with its credit and no link inside the card', () => {
    render({ ...BASE, ...PHOTO });
    expect(el().querySelector('.picture img')?.getAttribute('src')).toBe(PHOTO.photoUrl);
    expect(el().querySelector('.credit')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Foto: Jane Doe · CC BY-SA 4.0');
    expect(el().querySelectorAll('a').length).toBe(1);
  });

  it('falls back to the layout when there is no photo or it fails', () => {
    render({ ...BASE, ...PHOTO });
    el().querySelector('.picture img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el().querySelector('.picture.layout img')?.getAttribute('src')).toBe('assets/circuits/interlagos.png');
    expect(el().querySelector('.credit')).toBeNull();
  });

  it('shows an icon when no image loads', () => {
    render({ ...BASE, pathImage: '' });
    expect(el().querySelector('.picture img')).toBeNull();
    expect(el().querySelector('.picture .material-symbols-rounded')).not.toBeNull();
  });
});
