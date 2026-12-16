import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
    TestBed.configureTestingModule({ imports: [CircuitPanelComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(CircuitPanelComponent);
  });

  it('shows city with country, the lap record and the source', () => {
    fixture.componentRef.setInput('category', { name: 'Fórmula 1', categoryShort: 'FORMULA1' });
    const el = render(FULL);
    expect(el.querySelector('.place')?.textContent).toContain('São Paulo, Brasil');
    expect(el.querySelector('app-lap-record .time')?.textContent).toBe('1:10.540');
    expect(el.querySelector('app-lap-record .detail')?.textContent).toBe('Valtteri Bottas · 2018 · Fórmula 1');
    const link = el.querySelector<HTMLAnchorElement>('.foot a');
    expect(link?.textContent).toBe('Wikipedia');
    expect(link?.href).toBe(FULL.infoSourceUrl!);
    expect(el.querySelector('.updated')?.textContent).toContain('08/12/2026');
  });

  it('keeps today\'s layout when the new fields are missing', () => {
    const el = render(BASE);
    expect(el.querySelector('.place')?.textContent).toContain('Brasil');
    expect(el.querySelector('app-lap-record')).toBeNull();
    expect(el.querySelector('.foot')).toBeNull();
    expect(el.querySelectorAll('.stats > div').length).toBe(3);
    expect(el.querySelector('img')?.getAttribute('src')).toBe('assets/circuits/interlagos.png');
  });

  it('hides empty values instead of leaving gaps', () => {
    fixture.componentRef.setInput('category', { name: 'Fórmula 1' });
    const el = render({
      ...BASE, qtdCurves: null as unknown as number, pathImage: '', lapRecordTime: '1:10.540', lapRecordDriver: ' ',
      lapRecordYear: null, lapRecordCategory: 'Fórmula 1', infoUpdatedAt: '2026-12-08',
    });
    expect(el.querySelectorAll('.stats > div').length).toBe(2);
    expect(el.querySelector('.track')).toBeNull();
    expect(el.querySelector('app-lap-record .detail')?.textContent).toBe('Fórmula 1');
    expect(el.querySelector('.foot a')).toBeNull();
    expect(el.querySelector('.updated')).not.toBeNull();
  });

  it('never links to a source that is not https', () => {
    expect(render({ ...FULL, infoSourceUrl: 'javascript:alert(1)', infoUpdatedAt: 'ontem' }).querySelector('.foot')).toBeNull();
    expect(render({ ...FULL, infoSourceUrl: 'http://pt.wikipedia.org/x', infoUpdatedAt: 'ontem' }).querySelector('.foot')).toBeNull();
  });

  it('lists the facts, the record and then the photo beside the layout', () => {
    fixture.componentRef.setInput('category', { name: 'Fórmula 1' });
    const el = render({ ...FULL, photoUrl: 'https://cdn.example.com/p.webp', photoCredit: 'Jane', photoLicense: 'CC BY 4.0' });
    expect(Array.from(el.querySelector('.details')?.children ?? []).map(c => c.className)).toEqual(['facts', 'photo']);
    expect(Array.from(el.querySelector('.facts')?.children ?? []).map(c => c.className)).toEqual(['stats', 'record']);
    expect(el.querySelector('.record app-lap-record')?.classList).toContain('inline');
  });

  it('shows each number apart from its unit and label', () => {
    const el = render(BASE);
    const stats = Array.from(el.querySelectorAll('.stats > div'));
    expect(stats.map(s => s.querySelector('span')?.textContent)).toEqual(['Curvas', 'Comprimento', 'Inauguração']);
    expect(stats[1].querySelector('strong')?.childNodes[0].textContent).toBe('4.309');
    expect(stats[1].querySelector('small')?.textContent).toBe('km');
  });

  it('draws the layout as a mask so it takes the theme colour', () => {
    const track = render(BASE).querySelector<HTMLElement>('.track');
    expect(track?.style.getPropertyValue('--layout-mask')).toBe('url("assets/circuits/interlagos.png")');
    expect(track?.querySelector('img')?.crossOrigin).toBe('anonymous');
  });

  it('keeps the record when the circuit has no numbers', () => {
    fixture.componentRef.setInput('category', { name: 'Fórmula 1' });
    const el = render({ ...FULL, qtdCurves: null as unknown as number, length: null as unknown as number,
      yearInauguration: null as unknown as number });
    expect(el.querySelector('.stats')).toBeNull();
    expect(el.querySelector('.record app-lap-record .time')?.textContent).toBe('1:10.540');
  });

  it('shows the details alone when there is no layout', () => {
    const el = render({ ...FULL, pathImage: '' });
    expect(Array.from(el.querySelector('.content')?.children ?? []).map(c => c.className)).toEqual(['details']);
  });

  it('shows the lap record and the winners of the race category only', () => {
    fixture.componentRef.setInput('category', { name: 'Stock Car', categoryShort: 'STOCK_CAR' });
    const el = render({ ...FULL, lapRecords: [
      { category: 'Fórmula 1', time: '1:10.540' },
      { category: 'Stock Car', time: '1:19.002', driver: 'Gabriel', year: 2024 },
    ], recentWinners: [
      { year: 2024, category: 'Fórmula 1', driver: 'Max' },
      { year: 2024, category: 'Stock Car Pro Series', driver: 'Gabriel' },
    ] });
    expect(el.querySelector('app-lap-record .time')?.textContent).toBe('1:19.002');
    expect(el.querySelector('app-lap-record .detail')?.textContent).toBe('Gabriel · 2024 · Stock Car');
    expect(Array.from(el.querySelectorAll('app-recent-winners .driver')).map(d => d.textContent)).toEqual(['Gabriel']);
  });

  it('shows neither record nor winners when the race category has none at this circuit', () => {
    fixture.componentRef.setInput('category', { name: 'Porsche Cup', categoryShort: 'PORSCHE_CUP' });
    const el = render({ ...FULL, lapRecords: [{ category: 'Stock Car', time: '1:19.002' }],
      recentWinners: [{ year: 2024, category: 'Stock Car', driver: 'Gabriel' }] });
    expect(el.querySelector('app-lap-record')).toBeNull();
    expect(el.querySelector('app-recent-winners')).toBeNull();
    expect(el.querySelectorAll('.stats > div').length).toBe(3);
  });

  it('matches the race category to results written another way', () => {
    fixture.componentRef.setInput('category', { name: 'Fórmula 1', categoryShort: 'FORMULA1' });
    const el = render({ ...FULL, lapRecords: [{ category: 'F1', time: '1:10.540' }],
      recentWinners: [{ year: 2025, category: 'Formula One', driver: 'Lando Norris' }] });
    expect(el.querySelector('app-lap-record .time')?.textContent).toBe('1:10.540');
    expect(el.querySelector('app-recent-winners .driver')?.textContent).toBe('Lando Norris');
  });

  it('puts the layout on the left and the facts on the right on the race page', () => {
    const el = render(FULL);
    expect(el.querySelector('.circuit')?.classList).toContain('on-race');
    expect(Array.from(el.querySelector('.content')?.children ?? []).map(c => c.className)).toEqual(['layout', 'details']);
  });

  it('names the circuit by its short name when there is no full name', () => {
    const el = render({ ...BASE, description: null as unknown as string });
    expect(el.querySelector('.circuit-name')?.textContent).toBe('Interlagos');
  });

  describe('link to the circuit page', () => {
    const link = (el: HTMLElement) => el.querySelector<HTMLAnchorElement>('.page-link');

    it('shows "Ver circuito" when the circuit has a slug', () => {
      const el = render({ ...BASE, slug: 'interlagos' });
      expect(link(el)?.textContent).toContain('Ver circuito');
      expect(link(el)?.getAttribute('href')).toBe('/circuits/interlagos');
    });

    it('has no link without a slug', () => {
      expect(link(render({ ...BASE, slug: null }))).toBeNull();
      expect(link(render({ ...BASE, slug: ' ' }))).toBeNull();
    });
  });

  describe('on the circuit page', () => {
    const renderOnPage = (circuit: Circuit): HTMLElement => {
      fixture.componentRef.setInput('onCircuitPage', true);
      return render(circuit);
    };

    it('leaves the name, the photo, the link and the records to the page around it', () => {
      const el = renderOnPage({
        ...FULL, slug: 'interlagos', photoUrl: 'https://cdn.example.com/p.webp', photoCredit: 'Jane', photoLicense: 'CC BY 4.0',
      });
      expect(el.querySelector('.circuit-name')).toBeNull();
      expect(el.querySelector('.photo')).toBeNull();
      expect(el.querySelector('.page-link')).toBeNull();
      expect(el.querySelector('.track img')).not.toBeNull();
      expect(el.querySelector('app-lap-record')).toBeNull();
      expect(el.querySelector('h2')?.textContent).toBe('Sobre o traçado');
    });

    it('renders nothing when there is nothing to show', () => {
      const el = renderOnPage({ name: 'Interlagos', slug: 'interlagos' } as Circuit);
      expect(el.querySelector('.panel')).toBeNull();
    });
  });

  it('uses an uploaded image as it is', () => {
    const el = render({ ...BASE, pathImage: 'https://cdn.example.com/interlagos.png' });
    expect(el.querySelector('img')?.getAttribute('src')).toBe('https://cdn.example.com/interlagos.png');
  });

  it('prefers the stored layout and falls back to the local asset when it fails', () => {
    const el = render({ ...BASE, layoutImageUrl: 'https://cdn.example.com/layout.webp' });
    const img = () => el.querySelector<HTMLImageElement>('.track img');
    expect(img()?.getAttribute('src')).toBe('https://cdn.example.com/layout.webp');
    img()!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(img()?.getAttribute('src')).toBe('assets/circuits/interlagos.png');
    img()!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el.querySelector('.track')).toBeNull();
  });

  describe('photo', () => {
    const PHOTO: Circuit = {
      ...BASE,
      photoUrl: 'https://cdn.example.com/photo.webp',
      photoCredit: 'Jane Doe',
      photoLicense: 'CC BY-SA 4.0',
      photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:Interlagos.jpg',
    };

    it('shows the photo with author and licence, linking to the source', () => {
      const el = render(PHOTO);
      expect(el.querySelector('.photo img')?.getAttribute('src')).toBe(PHOTO.photoUrl!);
      expect(el.querySelector('.photo figcaption')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Foto: Jane Doe · CC BY-SA 4.0');
      const link = el.querySelector<HTMLAnchorElement>('.photo a');
      expect(link?.href).toBe(PHOTO.photoSourceUrl!);
      expect(link?.rel).toBe('noopener');
      expect(link?.target).toBe('_blank');
    });

    it('credits without a link when the source is not https', () => {
      const el = render({ ...PHOTO, photoSourceUrl: 'javascript:alert(1)' });
      expect(el.querySelector('.photo a')).toBeNull();
      expect(el.querySelector('.photo figcaption')?.textContent).toContain('Jane Doe');
    });

    it('stays hidden without credit, licence or https', () => {
      expect(render({ ...PHOTO, photoCredit: null }).querySelector('.photo')).toBeNull();
      expect(render({ ...PHOTO, photoLicense: ' ' }).querySelector('.photo')).toBeNull();
      expect(render({ ...PHOTO, photoUrl: 'http://cdn.example.com/photo.webp' }).querySelector('.photo')).toBeNull();
    });

    it('disappears when the photo fails to load', () => {
      const el = render(PHOTO);
      el.querySelector('.photo img')!.dispatchEvent(new Event('error'));
      fixture.detectChanges();
      expect(el.querySelector('.photo')).toBeNull();
    });
  });

  describe('layout credit', () => {
    const LAYOUT: Circuit = {
      ...BASE,
      layoutImageUrl: 'https://cdn.example.com/layout.png',
      layoutCredit: 'Will Pittenger',
      layoutLicense: 'CC BY-SA 3.0',
      layoutSourceUrl: 'https://commons.wikimedia.org/wiki/File:Interlagos.svg',
    };
    const caption = (el: HTMLElement) => el.querySelector('.layout figcaption');

    it('credits the layout read from Commons like the photo', () => {
      const el = render(LAYOUT);
      expect(caption(el)?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Traçado: Will Pittenger · CC BY-SA 3.0');
      const link = el.querySelector<HTMLAnchorElement>('.layout a');
      expect(link?.href).toBe(LAYOUT.layoutSourceUrl!);
      expect(link?.rel).toBe('noopener');
    });

    it('changes nothing without a credit', () => {
      const el = render({ ...LAYOUT, layoutCredit: null });
      expect(el.querySelector('.track img')).not.toBeNull();
      expect(caption(el)).toBeNull();
    });

    it('drops the credit when the local asset is shown instead', () => {
      const el = render(LAYOUT);
      el.querySelector('.track img')!.dispatchEvent(new Event('error'));
      fixture.detectChanges();
      expect(el.querySelector('.track img')?.getAttribute('src')).toBe('assets/circuits/interlagos.png');
      expect(caption(el)).toBeNull();
    });
  });
});
