/**
 * Replaces navigator.locks with one that grants every lock at once, so tests can flush requests
 * synchronously. Pass `null` to simulate a browser without the API.
 */
export function fakeTabLocks(locks: Pick<LockManager, 'request'> | null = {
  request: jasmine.createSpy('locks.request').and.callFake((_name: string, work: () => unknown) => work()),
}): void {
  Object.defineProperty(navigator, 'locks', { value: locks ?? undefined, configurable: true });
}

export function restoreTabLocks(): void {
  delete (navigator as { locks?: LockManager }).locks;
}
