import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Admin pages: only with a session that passed the 2FA step. */
export const authGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn() || inject(Router).createUrlTree(['/admin/login']);

/** The password page: someone already in goes straight to the admin. */
export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).isLoggedIn() || inject(Router).createUrlTree(['/admin']);

/** The 2FA pages: only right after a correct password, while its short-lived token lasts. */
export const challengeGuard: CanActivateFn = () =>
  inject(AuthService).hasChallenge() || inject(Router).createUrlTree(['/admin/login']);
