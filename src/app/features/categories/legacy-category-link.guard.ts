import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

/** Old links were /categories?categoria=KEY; send them to /categories/KEY so they keep working. */
export const legacyCategoryLinkGuard: CanActivateFn = route => {
  const key = route.queryParamMap.get('categoria');
  return key ? inject(Router).createUrlTree(['/categories', key]) : true;
};
