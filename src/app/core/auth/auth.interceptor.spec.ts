import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;

  const api = (path: string) => `${environment.apiUrl}${path}`;

  function logIn(): void {
    auth.login('admin', 'senha').subscribe();
    backend.expectOne(api('/auth/login')).flush({ token: 'tok', expiresInSeconds: 3600 });
  }

  beforeEach(() => {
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
  });

  afterEach(() => backend.verify());

  it('sends no token before login', () => {
    http.get(api('/events')).subscribe();
    expect(backend.expectOne(api('/events')).request.headers.has('Authorization')).toBeFalse();
  });

  it('sends the token to the API after login', () => {
    logIn();
    http.get(api('/admin/imports/runs')).subscribe();
    const req = backend.expectOne(api('/admin/imports/runs'));
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok');
  });

  it('never sends the token to other hosts', () => {
    logIn();
    http.get('https://api.open-meteo.com/v1/forecast').subscribe();
    http.get(`${environment.apiUrl}.evil.com/x`).subscribe();
    backend.match(() => true).forEach(req => expect(req.request.headers.has('Authorization')).toBeFalse());
  });

  it('drops the token and goes to login on 401', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    logIn();
    http.get(api('/admin/imports/runs')).subscribe({ error: () => undefined });
    backend.expectOne(api('/admin/imports/runs')).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBeFalse();
    expect(navigate).toHaveBeenCalledWith(['/admin/login']);
  });

  it('keeps the token out of browser storage', () => {
    logIn();
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('tok');
    expect(document.cookie).not.toContain('tok');
  });
});
