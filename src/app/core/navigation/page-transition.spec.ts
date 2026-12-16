import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withViewTransitions } from '@angular/router';
import { skipWhenPageIsUnchanged } from './page-transition';

@Component({ template: '' })
class BlankPage {}

describe('skipWhenPageIsUnchanged', () => {
  let router: Router;
  let skipped: boolean | undefined;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'a', component: BlankPage }, { path: 'b', component: BlankPage }],
          withViewTransitions({
            onViewTransitionCreated: info => {
              const skip = spyOn(info.transition, 'skipTransition').and.callThrough();
              skipWhenPageIsUnchanged(info);
              skipped = skip.calls.any();
            }
          })
        )
      ]
    });
    router = TestBed.inject(Router);
    await router.navigateByUrl('/a');
    skipped = undefined;
  });

  it('animates a change of page', async () => {
    await router.navigateByUrl('/b');
    expect(skipped).toBeFalse();
  });

  it('skips the animation when only the query or the anchor changes', async () => {
    await router.navigateByUrl('/a?ano=2026');
    expect(skipped).toBeTrue();

    await router.navigateByUrl('/a?ano=2026#calendario');
    expect(skipped).toBeTrue();
  });
});
