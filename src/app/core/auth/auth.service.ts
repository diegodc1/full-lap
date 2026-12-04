import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

interface LoginResponse {
  token: string;
  expiresInSeconds: number;
}

/** Keeps the admin token in memory only: a reload or the token's expiry asks for a new login. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly token = signal<string | null>(null);
  private expiryTimer?: ReturnType<typeof setTimeout>;

  readonly isLoggedIn = computed(() => this.token() !== null);

  login(username: string, password: string): Observable<void> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, { username, password })
      .pipe(map(res => this.start(res)));
  }

  currentToken(): string | null {
    return this.token();
  }

  logout(): void {
    clearTimeout(this.expiryTimer);
    this.token.set(null);
  }

  endSession(): void {
    this.logout();
    this.router.navigate(['/admin/login']);
  }

  private start(res: LoginResponse): void {
    this.token.set(res.token);
    clearTimeout(this.expiryTimer);
    this.expiryTimer = setTimeout(() => this.endSession(), res.expiresInSeconds * 1000);
  }
}
