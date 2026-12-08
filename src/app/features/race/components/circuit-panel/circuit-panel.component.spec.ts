import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Circuit } from '../../../../models/circuit.model';
import { CircuitPanelComponent } from './circuit-panel.component';

const BASE: Circuit = {
  name: 'Interlagos',
  description: 'Autódromo José Carlos Pace',
  length: 4.309,
  yearInauguration: 1940,
  qtdCurves: 15,
  country: 'Brasil',
  pathImage: '/circuits/interlagos.png',
};

const FULL: Circuit = {
  ...BASE,
  city: 'São Paulo',
  lapRecordTime: '1:10.540',
  lapRecordDriver: 'Valtteri Bottas',
  lapRecordYear: 2018,
  lapRecordCategory: 'Fórmula 1',
  infoSourceName: 'Wikipedia',
  infoSourceUrl: 'https://pt.wikipedia.org/wiki/Aut%C3%B3dromo_Jos%C3%A9_Carlos_Pace',
  infoUpdatedAt: '2026-12-08',
};

describe('CircuitPanelComponent', () => {
  let fixture: ComponentFixture<CircuitPanelComponent>;

  const render = (circuit: Circuit): HTMLElement => {
    fixture.componentRef.setInput('circuit', circuit);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CircuitPanelComponent] });
    fixture = TestBed.createComponent(CircuitPanelComponent);
  });

  it('shows city with country, the lap record and the source', () => {
    const el = render(FULL);
    expect(el.querySelector('.place')?.textContent).toContain('São Paulo, Brasil');
    expect(el.querySelector('.record-time')?.textContent).toBe('1:10.540');
    expect(el.querySelector('.record-detail')?.textContent).toBe('Valtteri Bottas · 2018 · Fórmula 1');
    const link = el.querySelector<HTMLAnchorElement>('.foot a');
    expect(link?.textContent).toBe('Wikipedia');
    expect(link?.href).toBe(FULL.infoSourceUrl!);
    expect(el.querySelector('.updated')?.textContent).toContain('08/12/2026');
  });

  it('keeps today\'s layout when the new fields are missing', () => {
    const el = render(BASE);
    expect(el.querySelector('.place')?.textContent).toContain('Brasil');
    expect(el.querySelector('.record')).toBeNull();
    expect(el.querySelector('.foot')).toBeNull();
    expect(el.querySelectorAll('.stats > div').length).toBe(3);
    expect(el.querySelector('img')?.getAttribute('src')).toBe('assets/circuits/interlagos.png');
  });

  it('hides empty values instead of leaving gaps', () => {
    const el = render({
      ...BASE, qtdCurves: null as unknown as number, pathImage: '', lapRecordTime: '1:10.540', lapRecordDriver: ' ',
      lapRecordYear: null, lapRecordCategory: 'Fórmula 1', infoUpdatedAt: '2026-12-08',
    });
    expect(el.querySelectorAll('.stats > div').length).toBe(2);
    expect(el.querySelector('.track')).toBeNull();
    expect(el.querySelector('.record-detail')?.textContent).toBe('Fórmula 1');
    expect(el.querySelector('.foot a')).toBeNull();
    expect(el.querySelector('.updated')).not.toBeNull();
  });

  it('never links to a source that is not a web address', () => {
    const el = render({ ...FULL, infoSourceUrl: 'javascript:alert(1)', infoUpdatedAt: 'ontem' });
    expect(el.querySelector('.foot')).toBeNull();
  });

  it('uses an uploaded image as it is', () => {
    const el = render({ ...BASE, pathImage: 'https://cdn.example.com/interlagos.png' });
    expect(el.querySelector('img')?.getAttribute('src')).toBe('https://cdn.example.com/interlagos.png');
  });
});
