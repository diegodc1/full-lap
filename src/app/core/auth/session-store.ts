import { finalize, Observable } from 'rxjs';

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms after which the session is no longer restored, whatever the tokens say. */
  expiresAt: number;
}

export const SESSION_KEY = 'fl-admin-session';
export const REFRESH_LOCK = 'fl-admin-refresh';

export function readSession(): StoredSession | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null');
    if (raw && typeof raw.accessToken === 'string' && typeof raw.refreshToken === 'string' && raw.expiresAt > Date.now()) {
      return raw;
    }
  } catch {
    /* corrupt entry: treated as no session */
  }
  localStorage.removeItem(SESSION_KEY);
  return null;
}

export function writeSession(session: StoredSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function removeSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

/** Epoch ms of the JWT's `exp` claim, or 0 when it cannot be read. */
export function jwtExpiry(token: string): number {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const exp = JSON.parse(atob(payload)).exp;
    return typeof exp === 'number' ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}

/**
 * Runs `work` holding a lock shared by every tab of the site, so two tabs never send the same
 * refresh token: the API treats that as theft and revokes the session.
 */
export function withRefreshLock<T>(work: () => Observable<T>): Observable<T> {
  const locks = navigator.locks;
  if (!locks) return work();
  return new Observable<T>(subscriber => {
    locks.request(REFRESH_LOCK, () => new Promise<void>(release => {
      work().pipe(finalize(release)).subscribe(subscriber);
    }));
  });
}
