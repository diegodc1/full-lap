import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { fakeTabLocks, restoreTabLocks } from './testing/fake-tab-locks';
import { SESSION_KEY } from './session-store';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;
  let navigate: jasmine.Spy;

  const api = (path: string) => `${environment.apiUrl}${path}`;
  const unauthorized = { status: 401, statusText: 'Unauthorized' };
  const tokens = (n: number) => ({
    accessToken: `access-${n}`, refreshToken: `refresh-${n}`, tokenType: 'Bearer', expiresInSeconds: 900, refreshExpiresInSeconds: 604800,
  });

  function signIn(): void {
    auth.login('admin', 'senha').subscribe();
    const login = backend.expectOne(api('/auth/login'));
    expect(login.request.headers.has('Authorization')).toBeFalse();
    login.flush({ status: '2FA_REQUIRED', mfaToken: 'mfa', totpConfigured: true, expiresInSeconds: 300 });
    auth.verifyTwoFactor({ code: '123456' }).subscribe();
    backend.expectOne(api('/auth/2fa/verify')).flush(tokens(1));
  }

  beforeEach(() => {
    localStorage.removeItem(SESSION_KEY);
    fakeTabLocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    navigate = spyOn(TestBed.inject(Router), 'navigate');
  });

  afterEach(() => {
    auth.endSession();
    backend.verify();
    restoreTabLocks();
  });

  it('sends no token before login', () => {
    http.get(api('/events')).subscribe();
    expect(backend.expectOne(api('/events')).request.headers.has('Authorization')).toBeFalse();
  });

  it('sends the access token to the API after the 2FA step', () => {
    signIn();
    http.get(api('/admin/categories')).subscribe();
    expect(backend.expectOne(api('/admin/categories')).request.headers.get('Authorization')).toBe('Bearer access-1');
  });

  it('never sends the token to other hosts', () => {
    signIn();
    http.get('https://api.open-meteo.com/v1/forecast').subscribe();
    http.get(`${environment.apiUrl}.evil.com/x`).subscribe();
    backend.match(() => true).forEach(req => expect(req.request.headers.has('Authorization')).toBeFalse());
  });

  it('renews the token once on 401 and repeats the call', () => {
    signIn();
    let body: unknown;
    http.get(api('/admin/categories')).subscribe(b => (body = b));
    backend.expectOne(api('/admin/categories')).flush(null, unauthorized);
    backend.expectOne(api('/auth/refresh')).flush(tokens(2));
    const retry = backend.expectOne(api('/admin/categories'));
    expect(retry.request.headers.get('Authorization')).toBe('Bearer access-2');
    retry.flush([]);
    expect(body).toEqual([]);
    expect(auth.isLoggedIn()).toBeTrue();
  });

  it('asks for a new login when the renewal is refused', () => {
    signIn();
    http.get(api('/admin/categories')).subscribe({ error: () => undefined });
    backend.expectOne(api('/admin/categories')).flush(null, unauthorized);
    backend.expectOne(api('/auth/refresh')).flush(null, unauthorized);
    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/admin/login']);
  });

  it('asks for a new login when the repeated call is refused too', () => {
    signIn();
    http.get(api('/admin/categories')).subscribe({ error: () => undefined });
    backend.expectOne(api('/admin/categories')).flush(null, unauthorized);
    backend.expectOne(api('/auth/refresh')).flush(tokens(2));
    backend.expectOne(api('/admin/categories')).flush(null, unauthorized);
    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('does not renew on 403 (no 2FA or no admin role)', () => {
    signIn();
    let status = 0;
    http.get(api('/admin/categories')).subscribe({ error: e => (status = e.status) });
    backend.expectOne(api('/admin/categories')).flush(null, { status: 403, statusText: 'Forbidden' });
    backend.expectNone(api('/auth/refresh'));
    expect(status).toBe(403);
    expect(auth.isLoggedIn()).toBeTrue();
  });

  it('a wrong 2FA code does not end anything or trigger a renewal', () => {
    auth.login('admin', 'senha').subscribe();
    backend.expectOne(api('/auth/login')).flush({ status: '2FA_REQUIRED', mfaToken: 'mfa', totpConfigured: true, expiresInSeconds: 300 });
    auth.verifyTwoFactor({ code: '000000' }).subscribe({ error: () => undefined });
    backend.expectOne(api('/auth/2fa/verify')).flush(null, unauthorized);
    backend.expectNone(api('/auth/refresh'));
    expect(auth.hasChallenge()).toBeTrue();
  });
});
