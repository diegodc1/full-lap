import { DOCUMENT, DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageText } from './seo-text';

export interface PageSeo extends PageText {
  /** Path of the page on the site, without the query string. */
  path: string;
  image?: string | null;
  robots?: string;
}

/** Route data: a fixed page sets `seo`; a page that loads its data sets the meta itself. */
export type RouteSeo = PageText & { robots?: string };

const DEFAULT_IMAGE = '/assets/logos/logo-2.png';

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  /** Applies route `seo` data after each navigation; call once at startup. */
  watchRoutes(): void {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(event => {
      if (event.id > 1) this.removeServerJsonLd();
      const seo = deepestSeo(this.router.routerState.snapshot.root);
      if (seo) this.setPage({ ...seo, path: this.currentPath() });
    });
  }

  setPage(page: PageSeo): void {
    const url = absoluteUrl(page.path);
    const image = absoluteUrl(page.image || DEFAULT_IMAGE);
    this.title.setTitle(page.title);
    this.setTags([
      { name: 'description', content: page.description },
      { name: 'robots', content: page.robots ?? 'index, follow' },
      { property: 'og:title', content: page.title },
      { property: 'og:description', content: page.description },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: url },
      { property: 'og:image', content: image },
      { name: 'twitter:title', content: page.title },
      { name: 'twitter:description', content: page.description },
      { name: 'twitter:image', content: image },
    ]);
    this.setCanonical(url);
  }

  /** Path of the current page, for a page that sets its own meta after loading. */
  currentPath(): string {
    return this.router.url.split(/[?#]/)[0] || '/';
  }

  private setTags(tags: { name?: string; property?: string; content: string }[]): void {
    for (const tag of tags) this.meta.updateTag(tag);
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = url;
  }

  /** The server writes JSON-LD for the first page only; it is stale after an in-app navigation. */
  private removeServerJsonLd(): void {
    this.document.head.querySelectorAll('script[type="application/ld+json"]').forEach(script => script.remove());
  }
}

function deepestSeo(route: ActivatedRouteSnapshot): RouteSeo | undefined {
  let seo: RouteSeo | undefined;
  for (let node: ActivatedRouteSnapshot | null = route; node; node = node.firstChild) {
    seo = (node.data['seo'] as RouteSeo | undefined) ?? seo;
  }
  return seo;
}

function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${environment.siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}
