import { DOCUMENT, Injectable, inject } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter, first } from 'rxjs';

const RELOADED_VERSION_KEY = 'fl-sw-reloaded-version';
const UNRECOVERABLE = 'unrecoverable';

/** Without this the service worker keeps serving the old build to anyone who visited before a deploy. */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly swUpdate = inject(SwUpdate);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  start(): void {
    if (!this.swUpdate.isEnabled) return;
    this.swUpdate.versionUpdates
      .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
      .subscribe(e => this.applyUpdate(e.latestVersion.hash));
    this.swUpdate.unrecoverable.subscribe(() => {
      if (this.claimReload(UNRECOVERABLE)) this.reload();
    });
  }

  reload(): void {
    this.document.location.reload();
  }

  reloadAt(url: string): void {
    this.document.location.assign(url);
  }

  private async applyUpdate(hash: string): Promise<void> {
    await this.swUpdate.activateUpdate().catch(() => false);
    this.reloadOnNextNavigation(hash);
  }

  // The visitor may be typing in a form, so the new version loads with the next page instead.
  private reloadOnNextNavigation(hash: string): void {
    this.router.events
      .pipe(filter((e): e is NavigationStart => e instanceof NavigationStart), first())
      .subscribe(e => {
        if (this.claimReload(hash)) this.reloadAt(e.url);
      });
  }

  // At most one reload per version: a worker that keeps failing must not trap the tab in a reload loop.
  private claimReload(version: string): boolean {
    try {
      const storage = this.document.defaultView?.sessionStorage;
      if (!storage || storage.getItem(RELOADED_VERSION_KEY) === version) return false;
      storage.setItem(RELOADED_VERSION_KEY, version);
      return true;
    } catch {
      return false;
    }
  }
}
