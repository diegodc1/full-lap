import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AnalyticsService, analyticsFreeGuard, isAdminPath } from './analytics.service';

@Component({ template: '' })
class BlankComponent {}

type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: unknown };

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let router: Router;
  let appended: HTMLScriptElement[];

  const gtagScripts = () => appended.filter(s => s.src.includes('googletagmanager.com/gtag/js'));

  beforeEach(() => {
    appended = [];
    spyOn(document.head, 'appendChild').and.callFake(<T extends Node>(node: T) => {
      appended.push(node as unknown as HTMLScriptElement);
      return node;
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: BlankComponent },
          { path: 'calendar', component: BlankComponent },
          { path: 'admin', canActivate: [analyticsFreeGuard], children: [{ path: '**', component: BlankComponent }] },
        ]),
      ],
    });
    service = TestBed.inject(AnalyticsService);
    router = TestBed.inject(Router);
    spyOn(service, 'reloadAt');
    service.start();
  });

  afterEach(() => {
    delete (window as AnalyticsWindow).dataLayer;
    delete (window as AnalyticsWindow).gtag;
  });

  it('tells admin paths apart', () => {
    expect(isAdminPath('/admin')).toBeTrue();
    expect(isAdminPath('/admin/login/codigo')).toBeTrue();
    expect(isAdminPath('/admin?x=1')).toBeTrue();
    expect(isAdminPath('/')).toBeFalse();
    expect(isAdminPath('/administracao')).toBeFalse();
    expect(isAdminPath('/race/admin')).toBeFalse();
  });

  it('never loads gtag on an admin page', async () => {
    await router.navigateByUrl('/admin/login');
    expect(gtagScripts().length).toBe(0);
    expect(service.isGtagLoaded()).toBeFalse();
    expect((window as AnalyticsWindow).dataLayer).toBeUndefined();
  });

  it('loads gtag once on the public pages', async () => {
    await router.navigateByUrl('/');
    await router.navigateByUrl('/calendar');
    expect(gtagScripts().length).toBe(1);
    expect(gtagScripts()[0].async).toBeTrue();
    expect(service.isGtagLoaded()).toBeTrue();
  });

  it('queues the first page view at once and fetches gtag.js only after the load event', async () => {
    spyOnProperty(document, 'readyState').and.returnValue('loading');
    await router.navigateByUrl('/');
    expect((window as AnalyticsWindow).dataLayer!.some(args => (args as IArguments)[0] === 'config')).toBeTrue();
    expect(gtagScripts().length).toBe(0);

    window.dispatchEvent(new Event('load'));
    expect(gtagScripts().length).toBe(1);
  });

  it('enters the admin without reloading when gtag never ran', async () => {
    expect(await router.navigateByUrl('/admin/login')).toBeTrue();
    expect(service.reloadAt).not.toHaveBeenCalled();
  });

  it('reloads the browser to enter the admin after gtag ran', async () => {
    await router.navigateByUrl('/');
    expect(await router.navigateByUrl('/admin/login')).toBeFalse();
    expect(service.reloadAt).toHaveBeenCalledOnceWith('/admin/login');
  });
});
