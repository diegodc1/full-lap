import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { resizedImageUrl } from '../../utils/remote-image.utils';
import { RemoteImageDirective } from './remote-image.directive';

const PHOTO = 'https://jenjqjjctlnbtekaehvz.supabase.co/storage/v1/object/public/category-images/circuits/photos/abc.jpg';

@Component({
  standalone: true,
  imports: [RemoteImageDirective],
  template: `<img [appRemoteImage]="src()" alt="" (failed)="failures = failures + 1" />`,
})
class HostComponent {
  readonly src = signal(PHOTO);
  failures = 0;
}

describe('RemoteImageDirective', () => {
  function setup(src = PHOTO) {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.src.set(src);
    fixture.detectChanges();
    const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
    const fail = () => {
      img.dispatchEvent(new Event('error'));
      fixture.detectChanges();
    };
    return { fixture, img, fail };
  }

  it('serves a circuit photo resized, with a srcset and async decoding', () => {
    const { img } = setup();

    expect(img.getAttribute('src')).toBe(resizedImageUrl(PHOTO, 960));
    expect(img.getAttribute('srcset')).toContain('1920w');
    expect(img.getAttribute('decoding')).toBe('async');
  });

  it('falls back to the original when the resized copy fails, then reports the second failure', () => {
    const { fixture, img, fail } = setup();

    fail();
    expect(img.getAttribute('src')).toBe(PHOTO);
    expect(img.hasAttribute('srcset')).toBeFalse();
    expect(fixture.componentInstance.failures).toBe(0);

    fail();
    expect(fixture.componentInstance.failures).toBe(1);
  });

  it('shows any other image as is and reports its first failure', () => {
    const { fixture, img, fail } = setup('https://upload.wikimedia.org/photo.jpg');

    expect(img.getAttribute('src')).toBe('https://upload.wikimedia.org/photo.jpg');
    expect(img.hasAttribute('srcset')).toBeFalse();
    fail();
    expect(fixture.componentInstance.failures).toBe(1);
  });

  it('tries the resized copy again when the photo changes', () => {
    const { fixture, img, fail } = setup();
    const other = PHOTO.replace('abc', 'def');

    fail();
    fixture.componentInstance.src.set(other);
    fixture.detectChanges();

    expect(img.getAttribute('src')).toBe(resizedImageUrl(other, 960));
  });
});
