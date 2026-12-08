import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CircuitRequest } from '../../models/admin.model';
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
});
