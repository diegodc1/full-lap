import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../../environments/environment';
import { AdminCategory, CategoryKey } from '../../models/admin.model';
import { CategoryFormComponent } from './category-form.component';

const KEYS: CategoryKey[] = [
  { key: 'FORMULA1', label: 'Fórmula 1', registered: true, hasOfficialReader: true },
  { key: 'TURISMO_NACIONAL', label: 'Turismo Nacional', registered: false, hasOfficialReader: false },
];

const F1 = {
  id: 'c1', name: 'Fórmula 1', categoryShort: 'FORMULA1', country: null, type: 'CAR', visible: true, imageUrl: null,
  color: '#E10600', secondaryColor: '#0B1B3F', displayOrder: 1, aiEnabled: true, officialUrls: [],
} as AdminCategory;

describe('CategoryFormComponent', () => {
  let backend: HttpTestingController;

  const open = (value: AdminCategory | null) => {
    const fixture = TestBed.createComponent(CategoryFormComponent);
    fixture.componentRef.setInput('value', value);
    fixture.detectChanges();
    backend.expectOne(`${environment.apiUrl}/admin/categories/keys`).flush(KEYS);
    return fixture.componentInstance;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CategoryFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations()],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  it('offers only the free keys for a new category', () => {
    const form = open(null);
    expect(form.keys().map(k => k.key)).toEqual(['TURISMO_NACIONAL']);
    expect(form.form.controls.categoryShort.enabled).toBeTrue();
  });

  it('locks the current key when editing and still sends it', () => {
    const form = open(F1);
    expect(form.keys().map(k => k.key)).toEqual(['FORMULA1']);
    expect(form.form.controls.categoryShort.disabled).toBeTrue();

    let sent = '';
    form.save.subscribe(r => sent = r.categoryShort);
    form.submit();
    expect(sent).toBe('FORMULA1');
  });

  it('shows an error when the keys cannot be read', () => {
    const fixture = TestBed.createComponent(CategoryFormComponent);
    fixture.detectChanges();
    backend.expectOne(`${environment.apiUrl}/admin/categories/keys`).flush(null, { status: 500, statusText: 'Error' });
    expect(fixture.componentInstance.keysState()).toBe('error');
  });
});
