import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize, map, Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthTokens, LoginChallenge, SecondFactor, TwoFactorSetup } from './auth.model';
import { jwtExpiry, readSession, removeSession, SESSION_KEY, StoredSession, writeSession } from './session-store';

interface Challenge {
  mfaToken: string;
  expiresAt: number;
}

/** Renews the access token this long before it expires. */
const REFRESH_MARGIN_MS = 60_000;
const MAX_SESSION_MS = 12 * 60 * 60 * 1000;

/**
 * Password first, then the 2FA code. The session is kept in localStorage, shared by every tab,
 * for 12 hours or until the refresh token expires, whichever comes first.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly url = `${environment.apiUrl}/auth`;

  private readonly challenge = signal<Challenge | null>(null);
  private readonly session = signal<StoredSession | null>(null);
  private refreshTimer?: ReturnType<typeof setTimeout>;
  private expiryTimer?: ReturnType<typeof setTimeout>;
  private refreshing$?: Observable<string>;

  readonly isLoggedIn = computed(() => this.session() !== null);

  constructor() {
    this.restore();
    window.addEventListener('storage', e => {
      if (e.key === SESSION_KEY || e.key === null) this.restore();
    });
  }

  login(username: string, password: string): Observable<LoginChallenge> {
    return this.http.post<LoginChallenge>(`${this.url}/login`, { username, password }).pipe(
      tap(res => this.challenge.set({ mfaToken: res.mfaToken, expiresAt: Date.now() + res.expiresInSeconds * 1000 }))
    );
  }

  hasChallenge(): boolean {
    const c = this.challenge();
    return c !== null && c.expiresAt > Date.now();
  }

  setupTwoFactor(): Observable<TwoFactorSetup> {
    return this.http.post<TwoFactorSetup>(`${this.url}/2fa/setup`, { mfaToken: this.mfaToken() });
  }

  /** Turns 2FA on and returns the recovery codes, which the API shows only this once. */
  confirmTwoFactor(code: string): Observable<string[]> {
    return this.http
      .post<AuthTokens>(`${this.url}/2fa/confirm`, { mfaToken: this.mfaToken(), code })
      .pipe(map(res => {
        this.start(res, sessionDeadline(res));
        return res.recoveryCodes ?? [];
      }));
  }

  verifyTwoFactor(factor: SecondFactor): Observable<void> {
    return this.http
      .post<AuthTokens>(`${this.url}/2fa/verify`, { mfaToken: this.mfaToken(), ...factor })
      .pipe(map(res => this.start(res, sessionDeadline(res))));
  }

  currentToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  /** One refresh at a time: calls that fail together wait for the same new token. */
  refresh(): Observable<string> {
    const current = this.session();
    if (!current) throw new Error('No session to refresh');
    this.refreshing$ ??= this.http.post<AuthTokens>(`${this.url}/refresh`, { refreshToken: current.refreshToken }).pipe(
      map(res => {
        this.start(res, current.expiresAt);
        return res.accessToken;
      }),
      finalize(() => (this.refreshing$ = undefined)),
      shareReplay(1)
    );
    return this.refreshing$;
  }

  /** Revokes the session on the API, then forgets it here even if the API cannot be reached. */
  logout(): void {
    const refreshToken = this.session()?.refreshToken;
    if (refreshToken) {
      this.http.post<void>(`${this.url}/logout`, { refreshToken }).subscribe({ error: () => undefined });
    }
    this.clear();
    this.router.navigate(['/admin/login']);
  }

  endSession(): void {
    this.clear();
    this.router.navigate(['/admin/login']);
  }

  private mfaToken(): string {
    return this.challenge()?.mfaToken ?? '';
  }

  private start(res: AuthTokens, expiresAt: number): void {
    this.challenge.set(null);
    const session = { accessToken: res.accessToken, refreshToken: res.refreshToken, expiresAt };
    writeSession(session);
    this.use(session, Date.now() + res.expiresInSeconds * 1000);
  }

  /** Picks up the saved session on load, or the one another tab just saved or removed. */
  private restore(): void {
    const saved = readSession();
    if (saved) this.use(saved, jwtExpiry(saved.accessToken));
    else if (this.session()) this.clear();
  }

  private use(session: StoredSession, accessExpiresAt: number): void {
    this.session.set(session);
    this.scheduleRefresh(accessExpiresAt - Date.now());
    clearTimeout(this.expiryTimer);
    this.expiryTimer = setTimeout(() => this.endSession(), session.expiresAt - Date.now());
  }

  /**
   * A hidden tab leaves the renewal to the visible one: the API revokes the session when the same
   * refresh token is used twice. A tab that skipped it renews on its next refused call.
   */
  private scheduleRefresh(expiresInMs: number): void {
    clearTimeout(this.refreshTimer);
    const delay = Math.max(expiresInMs - REFRESH_MARGIN_MS, 0);
    this.refreshTimer = setTimeout(() => {
      if (document.visibilityState === 'hidden') return;
      this.refresh().subscribe({ error: () => this.endSession() });
    }, delay);
  }

  private clear(): void {
    clearTimeout(this.refreshTimer);
    clearTimeout(this.expiryTimer);
    removeSession();
    this.challenge.set(null);
    this.session.set(null);
  }
}

function sessionDeadline(res: AuthTokens): number {
  return Date.now() + Math.min(MAX_SESSION_MS, res.refreshExpiresInSeconds * 1000);
}
