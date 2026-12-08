import { HttpErrorResponse } from '@angular/common/http';
import { FormControl } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { checkFile } from '../components/image-upload/image-upload.component';
import {
  apiErrorMessage, fromLines, fromLocalInput, imageSrc, notFutureDate, toLines, toLocalInput, urlLines, webUrlValidator,
} from './admin-format';

const error = (status: number, body: object | null = null) => new HttpErrorResponse({ status, error: body });

describe('admin-format', () => {
  it('serves uploaded images from the API host', () => {
    const origin = new URL(environment.apiUrl).origin;
    expect(imageSrc('/api/uploads/a.png')).toBe(`${origin}/api/uploads/a.png`);
    expect(imageSrc('https://cdn.site/x.jpg')).toBe('https://cdn.site/x.jpg');
    expect(imageSrc('/assets/f1.png')).toBe('/assets/f1.png');
    expect(imageSrc('javascript:alert(1)')).toBeNull();
    expect(imageSrc(null)).toBeNull();
  });

  it('turns one address per line into a list and back', () => {
    expect(fromLines(' https://a.com \n\nhttps://b.com\n')).toEqual(['https://a.com', 'https://b.com']);
    expect(toLines(['https://a.com', 'https://b.com'])).toBe('https://a.com\nhttps://b.com');
    expect(toLines(null)).toBe('');
  });

  it('accepts only http(s) addresses', () => {
    expect(urlLines(new FormControl('https://a.com\nhttp://b.com'))).toBeNull();
    expect(urlLines(new FormControl('https://a.com\njavascript:alert(1)'))).toEqual({ urlLines: 'javascript:alert(1)' });
    expect(webUrlValidator(new FormControl(''))).toBeNull();
    expect(webUrlValidator(new FormControl('ftp://x'))).toEqual({ webUrl: true });
  });

  it('refuses a date after today in Brasília', () => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2026-12-09T01:00:00Z'));
    try {
      expect(notFutureDate(new FormControl(''))).toBeNull();
      expect(notFutureDate(new FormControl('2026-12-08'))).toBeNull();
      expect(notFutureDate(new FormControl('2026-12-09'))).toEqual({ futureDate: true });
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('converts the API date-time to the input and back without a time zone shift', () => {
    expect(toLocalInput('2027-03-14T15:00:00')).toBe('2027-03-14T15:00');
    expect(fromLocalInput('2027-03-14T15:00')).toBe('2027-03-14T15:00:00');
  });

  it('explains API errors in plain words', () => {
    expect(apiErrorMessage(error(0))).toBe('Sem conexão com a API.');
    expect(apiErrorMessage(error(400, { fieldErrors: [{ field: 'name', message: 'Nome é obrigatório' }] }))).toBe('name: Nome é obrigatório');
    expect(apiErrorMessage(error(409, { message: 'Slug duplicado' }))).toBe('Slug duplicado');
    expect(apiErrorMessage(error(429, { retryAfterSeconds: 120 }))).toContain('120 segundos');
    expect(apiErrorMessage(error(415))).toContain('PNG, JPEG ou WEBP');
  });

  it('checks an image before sending it', () => {
    expect(checkFile({ type: 'image/png', size: 1000 })).toBe('');
    expect(checkFile({ type: 'image/svg+xml', size: 1000 })).toContain('PNG');
    expect(checkFile({ type: 'image/webp', size: 6 * 1024 * 1024 })).toContain('5 MB');
  });
});
