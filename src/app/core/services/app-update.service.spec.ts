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

  it('activates a new version and reloads the public page at once', fakeAsync(() => {
    setUp();

    versionUpdates.next(versionReady());
    flushMicrotasks();

    expect(swUpdate.activateUpdate).toHaveBeenCalled();
    expect(service.reload).toHaveBeenCalled();
  }));

  it('ignores version events that are not ready to use', fakeAsync(() => {
    setUp();

    versionUpdates.next({ type: 'VERSION_DETECTED', version: { hash: 'new' } });
    flushMicrotasks();

    expect(swUpdate.activateUpdate).not.toHaveBeenCalled();
    expect(service.reload).not.toHaveBeenCalled();
  }));

  it('on the admin waits for the next navigation and loads that page fresh', fakeAsync(() => {
    setUp();
    router.navigateByUrl('/admin/events');
    flushMicrotasks();

    versionUpdates.next(versionReady());
    flushMicrotasks();
    expect(service.reload).not.toHaveBeenCalled();

    router.navigateByUrl('/calendar');
    flushMicrotasks();
    expect(service.reloadAt).toHaveBeenCalledOnceWith('/calendar');
  }));

  it('reloads when the service worker cannot recover the cached version', () => {
    setUp();

    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'cache lost' });

    expect(service.reload).toHaveBeenCalled();
  });

  it('still reloads when activating the new version fails', fakeAsync(() => {
    setUp();
    swUpdate.activateUpdate.and.rejectWith(new Error('no worker'));

    versionUpdates.next(versionReady());
    flushMicrotasks();

    expect(service.reload).toHaveBeenCalled();
  }));

  it('does nothing when the service worker is off', () => {
    setUp(false);

    versionUpdates.next(versionReady());
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'x' });

    expect(service.reload).not.toHaveBeenCalled();
  });
});
