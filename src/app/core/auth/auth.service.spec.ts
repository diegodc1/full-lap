import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthTokens, LoginChallenge } from './auth.model';
import { AuthService } from './auth.service';
import { readSession, SESSION_KEY, writeSession } from './session-store';

const api = (path: string) => `${environment.apiUrl}${path}`;

const challenge = (totpConfigured = true): LoginChallenge => ({
  status: totpConfigured ? '2FA_REQUIRED' : '2FA_SETUP_REQUIRED',
  mfaToken: 'mfa-1',
  totpConfigured,
  expiresInSeconds: 300,
});

const HOUR = 3_600_000;

/** An unsigned JWT is enough: the site only reads its `exp`. */
const jwt = (expMs: number) => `h.${btoa(JSON.stringify({ exp: Math.floor(expMs / 1000) }))}.s`;

const tokens = (n: number, extra: Partial<AuthTokens> = {}): AuthTokens => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-${n}`,
  tokenType: 'Bearer',
  expiresInSeconds: 900,
  refreshExpiresInSeconds: 604800,
  ...extra,
});

describe('AuthService', () => {
  let auth: AuthService;
  let backend: HttpTestingController;
  let navigate: jasmine.Spy;

  function passPassword(totpConfigured = true): void {
    auth.login('admin', 'senha').subscribe();
    backend.expectOne(api('/auth/login')).flush(challenge(totpConfigured));
  }

  function signIn(): void {
    passPassword();
    auth.verifyTwoFactor({ code: '123456' }).subscribe();
    backend.expectOne(api('/auth/2fa/verify')).flush(tokens(1));
  }

  /** A new service instance reads storage again, as a page reload does. */
  function reload(): AuthService {
    return TestBed.runInInjectionContext(() => new AuthService());
  }

  beforeEach(() => {
    localStorage.removeItem(SESSION_KEY);
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    backend = TestBed.inject(HttpTestingController);
    navigate = spyOn(TestBed.inject(Router), 'navigate');
  });

  afterEach(() => {
    auth.endSession();
    backend.verify();
  });

  it('the password alone gives no access, only a 2FA challenge', () => {
    passPassword();
    expect(auth.isLoggedIn()).toBeFalse();
    expect(auth.hasChallenge()).toBeTrue();
    expect(auth.currentToken()).toBeNull();
  });

  it('sends the challenge token with the app code and starts the session', () => {
    passPassword();
    auth.verifyTwoFactor({ code: '123456' }).subscribe();
    const req = backend.expectOne(api('/auth/2fa/verify'));
    expect(req.request.body).toEqual({ mfaToken: 'mfa-1', code: '123456' });
    req.flush(tokens(1));
    expect(auth.isLoggedIn()).toBeTrue();
    expect(auth.currentToken()).toBe('access-1');
    expect(auth.hasChallenge()).toBeFalse();
  });

  it('accepts a recovery code in place of the app code', () => {
    passPassword();
    auth.verifyTwoFactor({ recoveryCode: 'ABCD-EFGH-JKLM' }).subscribe();
    const req = backend.expectOne(api('/auth/2fa/verify'));
    expect(req.request.body).toEqual({ mfaToken: 'mfa-1', recoveryCode: 'ABCD-EFGH-JKLM' });
    req.flush(tokens(1));
    expect(auth.isLoggedIn()).toBeTrue();
  });

  it('first access: setup, then confirm returns the recovery codes once', () => {
    passPassword(false);
    auth.setupTwoFactor().subscribe();
    expect(backend.expectOne(api('/auth/2fa/setup')).request.body).toEqual({ mfaToken: 'mfa-1' });

    let codes: string[] = [];
    auth.confirmTwoFactor('654321').subscribe(c => (codes = c));
    backend.expectOne(api('/auth/2fa/confirm')).flush(tokens(1, { recoveryCodes: ['AAAA-BBBB-CCCC'] }));
    expect(codes).toEqual(['AAAA-BBBB-CCCC']);
    expect(auth.isLoggedIn()).toBeTrue();
  });

  it('the challenge expires after its lifetime', fakeAsync(() => {
    passPassword();
    tick(301_000);
    expect(auth.hasChallenge()).toBeFalse();
  }));

  it('renews the access token a minute before it expires', fakeAsync(() => {
    signIn();
    tick(840_000);
    const req = backend.expectOne(api('/auth/refresh'));
    expect(req.request.body).toEqual({ refreshToken: 'refresh-1' });
    req.flush(tokens(2));
    expect(auth.currentToken()).toBe('access-2');
    auth.endSession();
  }));

  it('ends the session when the automatic renewal fails', fakeAsync(() => {
    signIn();
    tick(840_000);
    backend.expectOne(api('/auth/refresh')).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/admin/login']);
  }));

  it('calls that need a new token at the same time share one refresh', () => {
    signIn();
    const got: string[] = [];
    auth.refresh().subscribe(t => got.push(t));
    auth.refresh().subscribe(t => got.push(t));
    backend.expectOne(api('/auth/refresh')).flush(tokens(2));
    expect(got).toEqual(['access-2', 'access-2']);
  });

  it('logout revokes the session on the API and forgets it here', () => {
    signIn();
    auth.logout();
    const req = backend.expectOne(api('/auth/logout'));
    expect(req.request.body).toEqual({ refreshToken: 'refresh-1' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/admin/login']);
  });

  it('logout forgets the session even when the API cannot be reached', () => {
    signIn();
    auth.logout();
    backend.expectOne(api('/auth/logout')).error(new ProgressEvent('error'));
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('a reload keeps the session', () => {
    signIn();
    const reloaded = reload();
    expect(reloaded.isLoggedIn()).toBeTrue();
    expect(reloaded.currentToken()).toBe('access-1');
    reloaded.endSession();
  });

  it('keeps the 2FA challenge token and cookies out of storage', () => {
    passPassword();
    const stored = JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie;
    expect(stored).not.toContain('mfa-1');
  });

  it('after a reload, renews the token a minute before the expiry read from the JWT', fakeAsync(() => {
    writeSession({ accessToken: jwt(Date.now() + 120_000), refreshToken: 'refresh-1', expiresAt: Date.now() + HOUR });
    const reloaded = reload();
    tick(60_000);
    backend.expectOne(api('/auth/refresh')).flush(tokens(2));
    expect(reloaded.currentToken()).toBe('access-2');
    reloaded.endSession();
  }));

  it('does not restore a session past its deadline, and deletes it', () => {
    writeSession({ accessToken: 'access-1', refreshToken: 'refresh-1', expiresAt: Date.now() - 1 });
    expect(reload().isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('ends the session 12 hours after the login, even while renewing', fakeAsync(() => {
    passPassword();
    auth.verifyTwoFactor({ code: '123456' }).subscribe();
    backend.expectOne(api('/auth/2fa/verify')).flush(tokens(1, { expiresInSeconds: 13 * 3600 }));
    tick(12 * HOUR - 1);
    expect(auth.isLoggedIn()).toBeTrue();
    tick(1);
    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  }));

  it('a renewal keeps the deadline of the login', fakeAsync(() => {
    signIn();
    const deadline = readSession()!.expiresAt;
    tick(840_000);
    backend.expectOne(api('/auth/refresh')).flush(tokens(2));
    expect(readSession()).toEqual({ accessToken: 'access-2', refreshToken: 'refresh-2', expiresAt: deadline });
    auth.endSession();
  }));

  it('ends sooner when the refresh token expires before 12 hours', () => {
    passPassword();
    auth.verifyTwoFactor({ code: '123456' }).subscribe();
    backend.expectOne(api('/auth/2fa/verify')).flush(tokens(1, { refreshExpiresInSeconds: 3600 }));
    expect(readSession()!.expiresAt).toBeLessThanOrEqual(Date.now() + HOUR);
  });

  it('follows a logout or a renewal made in another tab', () => {
    signIn();
    writeSession({ ...readSession()!, accessToken: 'access-2', refreshToken: 'refresh-2' });
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEY }));
    expect(auth.currentToken()).toBe('access-2');

    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEY }));
    expect(auth.isLoggedIn()).toBeFalse();
  });
});
