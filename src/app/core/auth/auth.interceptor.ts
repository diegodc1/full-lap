import { HttpErrorResponse, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

const isApiCall = (url: string) => url.startsWith(`${environment.apiUrl}/`);
const isAuthFlow = (url: string) => /\/auth\/(login|refresh|2fa\/)/.test(url.slice(environment.apiUrl.length));
const isUnauthorized = (err: unknown) => err instanceof HttpErrorResponse && err.status === 401;
const withToken = (req: HttpRequest<unknown>, token: string) =>
  req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

/**
 * Sends the access token to the API only. When the API refuses it, renews it once and retries;
 * when that fails too, asks for a new login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.currentToken();
  if (!token || !isApiCall(req.url) || isAuthFlow(req.url)) return next(req);

  return next(withToken(req, token)).pipe(
    catchError(err => (isUnauthorized(err) && auth.isLoggedIn() ? retryRenewed(req, next, auth, err) : throwError(() => err)))
  );
};

function retryRenewed(req: HttpRequest<unknown>, next: HttpHandlerFn, auth: AuthService, original: unknown) {
  return auth.refresh().pipe(
    catchError(() => {
      auth.endSession();
      return throwError(() => original);
    }),
    switchMap(fresh => next(withToken(req, fresh))),
    catchError(err => {
      if (isUnauthorized(err)) auth.endSession();
      return throwError(() => err);
    })
  );
}
