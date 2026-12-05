import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

const isApiCall = (url: string) => url.startsWith(`${environment.apiUrl}/`);

/** Sends the admin token to the API only, and asks for a new login when it is refused. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.currentToken();
  if (!token || !isApiCall(req.url)) return next(req);

  const authorized = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  return next(authorized).pipe(
    catchError(err => {
      if (err instanceof HttpErrorResponse && err.status === 401) auth.endSession();
      return throwError(() => err);
    })
  );
};
