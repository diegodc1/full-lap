import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { ImageListUploadComponent } from './image-list-upload.component';

describe('ImageListUploadComponent', () => {
  let fixture: ComponentFixture<ImageListUploadComponent>;
  let changes: string[][];
  const el = () => fixture.nativeElement as HTMLElement;
  const component = () => fixture.componentInstance;

  const start = (urls: string[]) => {
    component().writeValue(urls);
    fixture.detectChanges();
  };

  const buttons = (label: string) =>
    Array.from(el().querySelectorAll<HTMLButtonElement>(`button[aria-label="${label}"]`));

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ImageListUploadComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(ImageListUploadComponent);
    changes = [];
    component().registerOnChange(v => changes.push(v));
  });

  it('shows every photo and marks the first as the main one', () => {
    start(['/api/uploads/a.jpg', '/api/uploads/b.jpg']);
    expect(el().querySelectorAll('.photo img').length).toBe(2);
    expect(el().querySelectorAll('.main').length).toBe(1);
  });

  it('adds an uploaded photo at the end', () => {
    start(['/api/uploads/a.jpg']);
    const input = el().querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'b.png', { type: 'image/png' })] });
    input.dispatchEvent(new Event('change'));

    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/admin/uploads/images`)
      .flush({ url: '/api/uploads/b.jpg' });

    expect(changes.at(-1)).toEqual(['/api/uploads/a.jpg', '/api/uploads/b.jpg']);
    expect(component().adder.value).toBeNull();
  });

  it('moves a photo and removes another', () => {
    start(['/api/uploads/a.jpg', '/api/uploads/b.jpg', '/api/uploads/c.jpg']);
    buttons('Mover para antes')[1].click();
    expect(changes.at(-1)).toEqual(['/api/uploads/b.jpg', '/api/uploads/a.jpg', '/api/uploads/c.jpg']);

    fixture.detectChanges();
    buttons('Remover foto')[2].click();
    expect(changes.at(-1)).toEqual(['/api/uploads/b.jpg', '/api/uploads/a.jpg']);
  });

  it('cannot move the first photo back or the last one forward', () => {
    start(['/api/uploads/a.jpg', '/api/uploads/b.jpg']);
    expect(buttons('Mover para antes')[0].disabled).toBeTrue();
    expect(buttons('Mover para depois')[1].disabled).toBeTrue();
  });

  it('stops offering uploads at the limit', () => {
    fixture.componentRef.setInput('max', 2);
    start(['/api/uploads/a.jpg', '/api/uploads/b.jpg']);
    expect(el().querySelector('app-image-upload')).toBeNull();
    expect(el().querySelector('.limit')?.textContent).toContain('2 fotos');
  });

  it('ignores a photo that is already in the list', () => {
    start(['/api/uploads/a.jpg']);
    component().adder.setValue('/api/uploads/a.jpg');
    expect(changes).toEqual([]);
  });
});
