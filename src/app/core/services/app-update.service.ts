import { DOCUMENT, Injectable, inject } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter, first } from 'rxjs';
import { isAdminPath } from './analytics.service';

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
      .subscribe(() => this.applyUpdate());
    this.swUpdate.unrecoverable.subscribe(() => this.reload());
  }

  reload(): void {
    this.document.location.reload();
  }

  reloadAt(url: string): void {
    this.document.location.assign(url);
  }

  private async applyUpdate(): Promise<void> {
    await this.swUpdate.activateUpdate().catch(() => false);
    if (isAdminPath(this.router.url)) {
      this.reloadOnNextNavigation();
    } else {
      this.reload();
    }
  }

  // An admin may be in the middle of a form, so the new version loads with the next page instead.
  private reloadOnNextNavigation(): void {
    this.router.events
      .pipe(filter((e): e is NavigationStart => e instanceof NavigationStart), first())
      .subscribe(e => this.reloadAt(e.url));
  }
}
