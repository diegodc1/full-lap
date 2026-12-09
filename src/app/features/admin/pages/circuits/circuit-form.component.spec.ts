import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { AdminCircuit, CircuitRequest } from '../../models/admin.model';
import { CircuitFormComponent } from './circuit-form.component';

describe('CircuitFormComponent', () => {
  let fixture: ComponentFixture<CircuitFormComponent>;
  let form: CircuitFormComponent['form'];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CircuitFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(CircuitFormComponent);
    fixture.detectChanges();
    form = fixture.componentInstance.form;
    form.patchValue({ name: 'Interlagos' });
  });

  it('rejects values the API would refuse', () => {
    form.patchValue({ latitude: 91, longitude: -181, lapRecordTime: '70 segundos', infoSourceUrl: 'javascript:alert(1)' });
    expect(form.controls.latitude.invalid).toBeTrue();
    expect(form.controls.longitude.invalid).toBeTrue();
    expect(form.controls.lapRecordTime.invalid).toBeTrue();
    expect(form.controls.infoSourceUrl.invalid).toBeTrue();
  });

  it('accepts the same record times as the API', () => {
    const time = form.controls.lapRecordTime;
    for (const ok of ['', '1:10', '1:10.540', '1:10.5401', '1:00:10.5', '58.2']) {
      time.setValue(ok);
      expect(time.valid).withContext(ok).toBeTrue();
    }
    for (const bad of ['70 segundos', '1:10.54012', '1:10.', '1:2:3:4']) {
      time.setValue(bad);
      expect(time.invalid).withContext(bad).toBeTrue();
    }
  });

  it('sends the new fields, with blanks as null', () => {
    let sent: CircuitRequest | undefined;
    fixture.componentInstance.save.subscribe(value => (sent = value));
    form.patchValue({
      city: ' São Paulo ', latitude: -23.7036, longitude: -46.6997, lapRecordTime: '1:10.540',
      lapRecordYear: 2018, infoSourceUrl: 'https://pt.wikipedia.org', infoUpdatedAt: '2026-12-08', lapRecordDriver: '  ',
    });
    fixture.componentInstance.submit();
    expect(sent).toEqual(jasmine.objectContaining({
      city: 'São Paulo', latitude: -23.7036, longitude: -46.6997, lapRecordTime: '1:10.540', lapRecordYear: 2018,
      lapRecordDriver: null, infoSourceUrl: 'https://pt.wikipedia.org', infoUpdatedAt: '2026-12-08',
    }));
  });

  it('asks for the credit when a photo is set and sends cleared images as blank', () => {
    let sent: CircuitRequest | undefined;
    fixture.componentInstance.save.subscribe(value => (sent = value));
    form.patchValue({ photoUrl: 'https://cdn.example.com/p.webp' });
    expect(form.hasError('photoCredit')).toBeTrue();
    form.patchValue({ photoUrl: null });
    fixture.componentInstance.submit();
    expect(sent).toEqual(jasmine.objectContaining({ layoutImageUrl: '', photoUrl: '', photoCredit: null }));
  });

  it('takes a Wikidata item only as Q and digits, and sends it', () => {
    let sent: CircuitRequest | undefined;
    fixture.componentInstance.save.subscribe(value => (sent = value));
    for (const bad of ['171387', 'Q', 'Q12a', 'https://www.wikidata.org/wiki/Q171387']) {
      form.patchValue({ wikidataId: bad });
      expect(form.controls.wikidataId.invalid).withContext(bad).toBeTrue();
    }
    form.patchValue({ wikidataId: 'Q171387' });
    fixture.componentInstance.submit();
    expect(sent?.wikidataId).toBe('Q171387');
  });

  it('sends a cleared Wikidata item as blank, so the API removes it', () => {
    let sent: CircuitRequest | undefined;
    fixture.componentInstance.save.subscribe(value => (sent = value));
    form.patchValue({ wikidataId: '' });
    fixture.componentInstance.submit();
    expect(sent?.wikidataId).toBe('');
  });

  it('only takes https for the photo page', () => {
    form.patchValue({ photoSourceUrl: 'http://example.com' });
    expect(form.controls.photoSourceUrl.invalid).toBeTrue();
  });

  it('blocks uploads until the circuit is saved', () => {
    expect(fixture.componentInstance.layoutBlocked()).toContain('Salve');
    expect(fixture.componentInstance.photoBlocked()).toContain('Salve');
  });

  it('asks to save the circuit before curiosities and winners', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-circuit-facts')).toBeNull();
    expect(el.querySelector('app-circuit-winners')).toBeNull();
    expect(el.textContent).toContain('Salve o circuito antes de adicionar curiosidades.');
    expect(el.textContent).toContain('Salve o circuito antes de adicionar vencedores.');
  });
});

describe('CircuitFormComponent editing a saved circuit', () => {
  const CIRCUIT = { id: 'c1', name: 'Interlagos', pathImage: '/circuits/interlagos.png' } as AdminCircuit;
  let fixture: ComponentFixture<CircuitFormComponent>;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CircuitFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(CircuitFormComponent);
    fixture.componentRef.setInput('value', CIRCUIT);
    fixture.detectChanges();
    backend = TestBed.inject(HttpTestingController);
  });

  it('loads the curiosities and winners of the saved circuit', () => {
    const api = `${environment.apiUrl}/admin/circuits/c1`;
    backend.expectOne(`${api}/facts`).flush([]);
    backend.expectOne(`${api}/winners`).flush([]);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-circuit-facts')).not.toBeNull();
    expect(el.querySelector('app-circuit-winners')).not.toBeNull();
  });

  it('asks for author and licence before a photo can be sent', () => {
    const c = fixture.componentInstance;
    expect(c.layoutBlocked()).toBe('');
    expect(c.photoBlocked()).toContain('autor e licença');
    c.form.patchValue({ photoCredit: 'Jane Doe', photoLicense: 'CC BY-SA 4.0' });
    expect(c.photoBlocked()).toBe('');
    c.form.patchValue({ photoSourceUrl: 'javascript:alert(1)' });
    expect(c.photoBlocked()).toContain('página da foto');
  });

  it('uploads the photo with its credit, keeps the address and reports the saved circuit', () => {
    const c = fixture.componentInstance;
    let saved: AdminCircuit | undefined;
    let url: string | null | undefined;
    c.imageSaved.subscribe(v => (saved = v));
    c.form.patchValue({ photoCredit: ' Jane Doe ', photoLicense: 'CC BY-SA 4.0', photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:P.jpg' });
    c.photoUploader(new File(['x'], 'p.jpg', { type: 'image/jpeg' })).subscribe(res => (url = res.url));
    const req = backend.expectOne(r => r.url === `${environment.apiUrl}/admin/circuits/c1/image`);
    expect(req.request.params.get('kind')).toBe('photo');
    expect((req.request.body as FormData).get('photoCredit')).toBe('Jane Doe');
    expect((req.request.body as FormData).get('photoSourceUrl')).toBe('https://commons.wikimedia.org/wiki/File:P.jpg');
    req.flush({ ...CIRCUIT, photoUrl: 'https://cdn.example.com/p.webp' });
    expect(url).toBe('https://cdn.example.com/p.webp');
    expect(saved?.photoUrl).toBe('https://cdn.example.com/p.webp');
  });

  it('keeps pathImage as it was', () => {
    let sent: CircuitRequest | undefined;
    fixture.componentInstance.save.subscribe(value => (sent = value));
    fixture.componentInstance.submit();
    expect(sent?.pathImage).toBe('/circuits/interlagos.png');
  });
});
