import { Component } from '@angular/core';
import { TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SwUpdate, UnrecoverableStateEvent, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdateService } from './app-update.service';

@Component({ template: '' })
class BlankComponent {}

describe('AppUpdateService', () => {
  let versionUpdates: Subject<VersionEvent>;
  let unrecoverable: Subject<UnrecoverableStateEvent>;
  let swUpdate: jasmine.SpyObj<SwUpdate> & { isEnabled: boolean };
  let service: AppUpdateService;
  let router: Router;

  const versionReady = (): VersionEvent => ({
    type: 'VERSION_READY',
    currentVersion: { hash: 'old' },
    latestVersion: { hash: 'new' },
  });

  function setUp(enabled = true): void {
    versionUpdates = new Subject();
    unrecoverable = new Subject();
    swUpdate = Object.assign(jasmine.createSpyObj<SwUpdate>('SwUpdate', ['activateUpdate']), {
      isEnabled: enabled,
      versionUpdates: versionUpdates.asObservable(),
      unrecoverable: unrecoverable.asObservable(),
    });
    swUpdate.activateUpdate.and.resolveTo(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: BlankComponent },
          { path: 'calendar', component: BlankComponent },
          { path: 'admin', children: [{ path: '**', component: BlankComponent }] },
        ]),
        { provide: SwUpdate, useValue: swUpdate },
      ],
    });
    service = TestBed.inject(AppUpdateService);
    router = TestBed.inject(Router);
    spyOn(service, 'reload');
    spyOn(service, 'reloadAt');
    service.start();
  }

  function navigate(url: string): void {
    router.navigateByUrl(url);
    flushMicrotasks();
  }

  afterEach(() => sessionStorage.clear());

  for (const page of ['/', '/admin/events']) {
    it(`on ${page} activates the new version but reloads only with the next navigation`, fakeAsync(() => {
      setUp();
      navigate(page);

      versionUpdates.next(versionReady());
      flushMicrotasks();
      expect(swUpdate.activateUpdate).toHaveBeenCalled();
      expect(service.reload).not.toHaveBeenCalled();
      expect(service.reloadAt).not.toHaveBeenCalled();

      navigate('/calendar');
      expect(service.reloadAt).toHaveBeenCalledOnceWith('/calendar');
    }));
  }

  it('ignores version events that are not ready to use', fakeAsync(() => {
    setUp();

    versionUpdates.next({ type: 'VERSION_DETECTED', version: { hash: 'new' } });
    flushMicrotasks();

    expect(swUpdate.activateUpdate).not.toHaveBeenCalled();
    expect(service.reload).not.toHaveBeenCalled();
  }));

  it('reloads at most once for the same version, even when activating it fails', fakeAsync(() => {
    setUp();
    swUpdate.activateUpdate.and.rejectWith(new Error('no worker'));

    versionUpdates.next(versionReady());
    flushMicrotasks();
    navigate('/calendar');
    versionUpdates.next(versionReady());
    flushMicrotasks();
    navigate('/');

    expect(service.reloadAt).toHaveBeenCalledOnceWith('/calendar');
    expect(service.reload).not.toHaveBeenCalled();
  }));

  it('reloads for a newer version after one was already loaded', fakeAsync(() => {
    setUp();
    sessionStorage.setItem('fl-sw-reloaded-version', 'old');

    versionUpdates.next(versionReady());
    flushMicrotasks();
    navigate('/calendar');

    expect(service.reloadAt).toHaveBeenCalledOnceWith('/calendar');
  }));

  it('reloads only once when the service worker cannot recover the cached version', () => {
    setUp();

    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'cache lost' });
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'cache lost' });

    expect(service.reload).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the service worker is off', () => {
    setUp(false);

    versionUpdates.next(versionReady());
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'x' });

    expect(service.reload).not.toHaveBeenCalled();
    expect(service.reloadAt).not.toHaveBeenCalled();
  });
});
