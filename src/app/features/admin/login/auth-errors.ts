import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models/admin.model';

/** What to tell the person when a login step is refused; 401 means a different thing at each step. */
export function authError(err: HttpErrorResponse, unauthorized: string): string {
  const body = (err.error ?? {}) as ApiError;
  switch (err.status) {
    case 0:
      return 'Sem conexão com a API.';
    case 400:
      return body.fieldErrors?.[0]?.message ?? 'Confira o que foi digitado.';
    case 401:
      return unauthorized;
    case 409:
      return 'Esta etapa já foi feita. Entre de novo.';
    case 429:
      return `Muitas tentativas. Espere ${body.retryAfterSeconds ?? 30} segundos e tente de novo.`;
    default:
      return 'Não foi possível entrar agora. Tente de novo.';
  }
}

export const SIX_DIGITS = /^\d{6}$/;
export const RECOVERY_CODE = /^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/;
