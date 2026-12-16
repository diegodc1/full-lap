import { DOCUMENT, Injectable, inject } from '@angular/core';
import { CanActivateFn, NavigationEnd, Router } from '@angular/router';
import { inject as injectVercelAnalytics } from '@vercel/analytics';
import { filter } from 'rxjs';

const GA_ID = 'G-RYMMMVLH1G';
const GA_SCRIPT = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
const ADMIN_PATH = /^\/admin(?:[/?#]|$)/;

export function isAdminPath(path: string): boolean {
  return ADMIN_PATH.test(path);
}

type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag };

/** Third-party analytics run only on the public pages, never next to the admin token. */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private gtagLoaded = false;

  start(): void {
    injectVercelAnalytics({ beforeSend: event => (isAdminPath(new URL(event.url).pathname) ? null : event) });
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => this.onPage(e.urlAfterRedirects));
  }

  isGtagLoaded(): boolean {
    return this.gtagLoaded;
  }

  /** A full page load leaves the gtag code behind. */
  reloadAt(url: string): void {
    this.document.location.assign(url);
  }

  private onPage(url: string): void {
    if (!this.gtagLoaded && !isAdminPath(url)) this.loadGtag();
  }

  /** Same snippet Google gives; the config call queues the first page view and GA follows SPA navigation itself. */
  private loadGtag(): void {
    this.gtagLoaded = true;
    const win = this.document.defaultView as AnalyticsWindow;
    win.dataLayer = win.dataLayer || [];
    win.gtag = function () {
      // gtag.js reads the arguments object, not an array.
      win.dataLayer!.push(arguments);
    };
    win.gtag('js', new Date());
    win.gtag('config', GA_ID);
    this.afterPageLoad(() => this.appendGtagScript());
  }

  /** gtag.js weighs ~180 kB: it waits for the load event so it does not compete with the page; the config queued above still sends the first page view. */
  private afterPageLoad(run: () => void): void {
    if (this.document.readyState === 'complete') run();
    else this.document.defaultView!.addEventListener('load', run, { once: true });
  }

  private appendGtagScript(): void {
    const script = this.document.createElement('script');
    script.async = true;
    script.src = GA_SCRIPT;
    this.document.head.appendChild(script);
  }
}

/** Opening /admin from a page that already ran gtag reloads the browser, so the admin starts without it. */
export const analyticsFreeGuard: CanActivateFn = (_route, state) => {
  const analytics = inject(AnalyticsService);
  if (!analytics.isGtagLoaded()) return true;
  analytics.reloadAt(state.url);
  return false;
};
