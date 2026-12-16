import { inject } from '@angular/core';
import { IsActiveMatchOptions, Router, ViewTransitionInfo, withViewTransitions } from '@angular/router';

const SAME_PAGE: IsActiveMatchOptions = {
  paths: 'exact',
  matrixParams: 'exact',
  queryParams: 'ignored',
  fragment: 'ignored'
};

export function skipWhenPageIsUnchanged({ transition }: ViewTransitionInfo): void {
  const router = inject(Router);
  const target = router.currentNavigation()?.finalUrl;
  if (target && router.isActive(target, SAME_PAGE)) {
    transition.skipTransition();
  }
}

export const withPageTransitions = () =>
  withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated: skipWhenPageIsUnchanged });
