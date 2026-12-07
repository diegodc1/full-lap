import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard, challengeGuard, guestGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('admin guards', () => {
  const state = { loggedIn: false, challenge: false };
  const fakeAuth = { isLoggedIn: () => state.loggedIn, hasChallenge: () => state.challenge };

  const run = (guard: CanActivateFn) =>
    TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
  const path = (result: unknown) => TestBed.inject(Router).serializeUrl(result as UrlTree);

  beforeEach(() => {
    state.loggedIn = false;
    state.challenge = false;
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: AuthService, useValue: fakeAuth }] });
  });

  describe('authGuard', () => {
    it('lets a session that passed 2FA in', () => {
      state.loggedIn = true;
      expect(run(authGuard)).toBeTrue();
    });

    it('sends everyone else to the login', () => {
      expect(path(run(authGuard))).toBe('/admin/login');
    });

    it('a password without the 2FA step is not enough', () => {
      state.challenge = true;
      expect(path(run(authGuard))).toBe('/admin/login');
    });
  });

  describe('guestGuard', () => {
    it('shows the login to who is out', () => {
      expect(run(guestGuard)).toBeTrue();
    });

    it('sends who is in straight to the admin', () => {
      state.loggedIn = true;
      expect(path(run(guestGuard))).toBe('/admin');
    });
  });

  describe('challengeGuard', () => {
    it('opens the 2FA pages right after a correct password', () => {
      state.challenge = true;
      expect(run(challengeGuard)).toBeTrue();
    });

    it('sends back to the password without a live challenge', () => {
      expect(path(run(challengeGuard))).toBe('/admin/login');
    });
  });
});
