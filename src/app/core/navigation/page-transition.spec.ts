import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { withPageTransitions } from './page-transition';

@Component({ template: '' })
class BlankPage {}

// A real View Transition crashes the headless Chrome that runs Karma.
function fakeViewTransition(): ViewTransition {
  const done = Promise.resolve();
  return {
    ready: done,
    finished: done,
    updateCallbackDone: done,
    skipTransition: jasmine.createSpy('skipTransition'),
    types: new Set()
  } as unknown as ViewTransition;
}

describe('withPageTransitions', () => {
  let router: Router;
  let transition: ViewTransition;
  let startViewTransition: jasmine.Spy;

  beforeEach(async () => {
    transition = fakeViewTransition();
    startViewTransition = spyOn(document, 'startViewTransition').and.callFake(update => {
      if (typeof update === 'function') update();
      return transition;
    });
    TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        provideRouter([{ path: 'a', component: BlankPage }, { path: 'b', component: BlankPage }], withPageTransitions())
      ]
    });
    router = TestBed.inject(Router);
    await router.navigateByUrl('/a');
  });

  it('skips the animation on the first load', () => {
    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it('animates a change of page', async () => {
    await router.navigateByUrl('/b');
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(transition.skipTransition).not.toHaveBeenCalled();
  });

  it('skips the animation when only the query or the anchor changes', async () => {
    await router.navigateByUrl('/a?ano=2026');
    expect(transition.skipTransition).toHaveBeenCalledTimes(1);

    await router.navigateByUrl('/a?ano=2026#calendario');
    expect(transition.skipTransition).toHaveBeenCalledTimes(2);
  });
});
