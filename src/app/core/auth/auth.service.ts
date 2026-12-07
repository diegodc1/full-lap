import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize, map, Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthTokens, LoginChallenge, SecondFactor, TwoFactorSetup } from './auth.model';

interface Challenge {
  mfaToken: string;
  totpConfigured: boolean;
  expiresAt: number;
}

interface Session {
  accessToken: string;
  refreshToken: string;
}

/** Renews the access token this long before it expires. */
const REFRESH_MARGIN_MS = 60_000;

/**
 * Password first, then the 2FA code. Tokens live in memory only: a reload asks for a new login,
 * and nothing an injected script could read is left in storage or cookies.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly url = `${environment.apiUrl}/auth`;

  private readonly challenge = signal<Challenge | null>(null);
  private readonly session = signal<Session | null>(null);
  private refreshTimer?: ReturnType<typeof setTimeout>;
  private refreshing$?: Observable<string>;

  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly needsSetup = computed(() => this.challenge()?.totpConfigured === false);

  login(username: string, password: string): Observable<LoginChallenge> {
    return this.http.post<LoginChallenge>(`${this.url}/login`, { username, password }).pipe(
      tap(res => this.challenge.set({
        mfaToken: res.mfaToken,
        totpConfigured: res.totpConfigured,
        expiresAt: Date.now() + res.expiresInSeconds * 1000,
      }))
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
        this.start(res);
        return res.recoveryCodes ?? [];
      }));
  }

  verifyTwoFactor(factor: SecondFactor): Observable<void> {
    return this.http
      .post<AuthTokens>(`${this.url}/2fa/verify`, { mfaToken: this.mfaToken(), ...factor })
      .pipe(map(res => this.start(res)));
  }

  currentToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  /** One refresh at a time: calls that fail together wait for the same new token. */
  refresh(): Observable<string> {
    const refreshToken = this.session()?.refreshToken;
    if (!refreshToken) throw new Error('No session to refresh');
    this.refreshing$ ??= this.http.post<AuthTokens>(`${this.url}/refresh`, { refreshToken }).pipe(
      map(res => {
        this.start(res);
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

  private start(res: AuthTokens): void {
    this.challenge.set(null);
    this.session.set({ accessToken: res.accessToken, refreshToken: res.refreshToken });
    this.scheduleRefresh(res.expiresInSeconds * 1000);
  }

  private scheduleRefresh(expiresInMs: number): void {
    clearTimeout(this.refreshTimer);
    const delay = Math.max(expiresInMs - REFRESH_MARGIN_MS, 0);
    this.refreshTimer = setTimeout(() => this.refresh().subscribe({ error: () => this.endSession() }), delay);
  }

  private clear(): void {
    clearTimeout(this.refreshTimer);
    this.challenge.set(null);
    this.session.set(null);
  }
}
