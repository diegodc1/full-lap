import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { Router, provideRouter } from '@angular/router';
import { SeoService } from './seo.service';

@Component({ template: '' })
class BlankComponent {}

describe('SeoService', () => {
  let service: SeoService;
  let document: Document;
  let router: Router;

  const content = (selector: string) => document.head.querySelector(selector)?.getAttribute('content');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([
        { path: 'circuits', component: BlankComponent, data: { seo: { title: 'Circuitos | FullLap', description: 'Lista de circuitos' } } },
        { path: 'admin', data: { seo: { title: 'Admin', description: 'Restrita', robots: 'noindex, nofollow' } }, children: [
          { path: 'events', component: BlankComponent },
        ] },
        { path: 'race/:slug', component: BlankComponent },
      ])],
    });
    service = TestBed.inject(SeoService);
    document = TestBed.inject(DOCUMENT);
    router = TestBed.inject(Router);
    document.head.querySelectorAll('link[rel="canonical"], script[type="application/ld+json"]').forEach(el => el.remove());
  });

  it('sets title, description, robots, Open Graph, Twitter and canonical on the site URL', () => {
    service.setPage({ title: 'GP 2027 | FullLap', description: 'Horários', path: '/race/gp-2027', image: 'https://img.test/a.jpg' });

    expect(document.title).toBe('GP 2027 | FullLap');
    expect(content('meta[name="description"]')).toBe('Horários');
    expect(content('meta[name="robots"]')).toBe('index, follow');
    expect(content('meta[property="og:title"]')).toBe('GP 2027 | FullLap');
    expect(content('meta[property="og:url"]')).toBe('https://fullap.site/race/gp-2027');
    expect(content('meta[property="og:image"]')).toBe('https://img.test/a.jpg');
    expect(content('meta[name="twitter:description"]')).toBe('Horários');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://fullap.site/race/gp-2027');
  });

  it('makes a relative image absolute and falls back to the logo', () => {
    service.setPage({ title: 'A', description: 'B', path: '/', image: 'assets/x.png' });
    expect(content('meta[property="og:image"]')).toBe('https://fullap.site/assets/x.png');

    service.setPage({ title: 'A', description: 'B', path: '/' });
    expect(content('meta[property="og:image"]')).toBe('https://fullap.site/assets/logos/logo-2.png');
  });

  it('keeps a single canonical link when called again', () => {
    service.setPage({ title: 'A', description: 'B', path: '/a' });
    service.setPage({ title: 'A', description: 'B', path: '/b' });

    const links = document.head.querySelectorAll('link[rel="canonical"]');
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('href')).toBe('https://fullap.site/b');
  });

  it('applies route seo data, without the query string in the canonical', async () => {
    service.watchRoutes();
    await router.navigateByUrl('/circuits?q=interlagos');

    expect(document.title).toBe('Circuitos | FullLap');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://fullap.site/circuits');
  });

  it('inherits noindex from the parent route', async () => {
    service.watchRoutes();
    await router.navigateByUrl('/admin/events');

    expect(content('meta[name="robots"]')).toBe('noindex, nofollow');
  });

  it('drops the server JSON-LD after an in-app navigation, not on the first one', async () => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    document.head.appendChild(script);
    service.watchRoutes();

    await router.navigateByUrl('/race/gp');
    expect(document.head.contains(script)).toBeTrue();

    await router.navigateByUrl('/circuits');
    expect(document.head.contains(script)).toBeFalse();
  });

  it('currentPath strips the query and the fragment', async () => {
    await router.navigateByUrl('/race/gp?x=1#top');
    expect(service.currentPath()).toBe('/race/gp');
  });
});
