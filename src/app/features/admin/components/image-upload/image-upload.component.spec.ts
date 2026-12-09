import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { ImageUploadComponent } from './image-upload.component';

describe('ImageUploadComponent', () => {
  let fixture: ComponentFixture<ImageUploadComponent>;
  const el = () => fixture.nativeElement as HTMLElement;

  const pickFile = (file: File) => {
    const input = el().querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ImageUploadComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(ImageUploadComponent);
  });

  it('sends the file through the given uploader and keeps the address it returns', () => {
    const uploader = jasmine.createSpy('uploader').and.returnValue(of({ url: 'https://cdn.example.com/l.webp' }));
    fixture.componentRef.setInput('uploader', uploader);
    fixture.detectChanges();
    const file = new File(['x'], 'l.png', { type: 'image/png' });
    pickFile(file);
    expect(uploader).toHaveBeenCalledWith(file);
    expect(fixture.componentInstance.value()).toBe('https://cdn.example.com/l.webp');
    expect(el().querySelector('.preview img')?.getAttribute('src')).toBe('https://cdn.example.com/l.webp');
  });

  it('explains why it is blocked and does not let a file be picked', () => {
    fixture.componentRef.setInput('blocked', 'Salve o circuito antes de enviar imagens.');
    fixture.detectChanges();
    expect(el().querySelector<HTMLInputElement>('input[type=file]')?.disabled).toBeTrue();
    expect(el().textContent).toContain('Salve o circuito antes de enviar imagens.');
  });
});
