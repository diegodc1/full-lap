import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, ValidationErrors } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { ApiError } from './admin.model';
import { httpsUrl } from '../../../utils/source.utils';

const apiOrigin = new URL(environment.apiUrl).origin;

/** Uploaded images come back as /api/uploads/...: they live on the API host, not on the site. */
export function imageSrc(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('/api/')) return apiOrigin + url;
  return /^https?:\/\//.test(url) || url.startsWith('/') ? url : null;
}

export const toLines = (list: string[] | null | undefined): string => (list ?? []).join('\n');

export const fromLines = (text: string | null | undefined): string[] =>
  (text ?? '').split('\n').map(line => line.trim()).filter(Boolean);

/** Each non-empty line must be an http(s) address. */
export function urlLines(control: AbstractControl): ValidationErrors | null {
  const bad = fromLines(control.value).find(line => !isWebUrl(line));
  return bad ? { urlLines: bad } : null;
}

export function webUrlValidator(control: AbstractControl): ValidationErrors | null {
  const value = (control.value ?? '').trim();
  return !value || isWebUrl(value) ? null : { webUrl: true };
}

export function httpsUrlValidator(control: AbstractControl): ValidationErrors | null {
  const value = (control.value ?? '').trim();
  return !value || httpsUrl(value) ? null : { httpsUrl: true };
}

/** yyyy-MM-dd in Brasília, the day the API uses for @PastOrPresent. */
export const todayInBrazil = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

export function notFutureDate(control: AbstractControl): ValidationErrors | null {
  const value: string = control.value ?? '';
  return value && value > todayInBrazil() ? { futureDate: true } : null;
}

function isWebUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** API LocalDateTime (yyyy-MM-ddTHH:mm:ss) ↔ <input type="datetime-local"> (yyyy-MM-ddTHH:mm). */
export const toLocalInput = (datetime: string | null | undefined): string => (datetime ?? '').slice(0, 16);
export const fromLocalInput = (value: string): string => (value.length === 16 ? `${value}:00` : value);

export const emptyToNull = (value: string | null | undefined): string | null => (value?.trim() ? value.trim() : null);

export function apiErrorMessage(err: HttpErrorResponse): string {
  const body = (err.error ?? {}) as ApiError;
  const field = body.fieldErrors?.[0];
  switch (err.status) {
    case 0:
      return 'Sem conexão com a API.';
    case 400:
      return field ? `${field.field}: ${field.message}` : body.message || 'Dados inválidos.';
    case 403:
      return 'Sem permissão. Entre de novo com o código do autenticador.';
    case 404:
      return 'O registro não existe mais. Recarregue a lista.';
    case 409:
      return body.message || 'Já existe um registro com esse nome.';
    case 413:
      return 'A imagem passa de 5 MB.';
    case 415:
      return 'Envie uma imagem PNG, JPEG ou WEBP.';
    case 429:
      return `Muitas tentativas. Espere ${body.retryAfterSeconds ?? 30} segundos.`;
    default:
      return 'Algo deu errado. Tente de novo.';
  }
}
