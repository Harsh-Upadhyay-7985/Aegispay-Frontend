import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthStore } from './auth.store';
import { Role } from '../models/user.model';

/** UI-level gate only -- the backend re-checks every role requirement
 * itself on every request regardless of what this allows through. */
export function roleGuard(allowedRoles: Role[]): CanActivateFn {
  return () => {
    const store = inject(AuthStore);
    const router = inject(Router);
    const role = store.role();
    if (role && allowedRoles.includes(role)) {
      return true;
    }
    return router.createUrlTree(['/access-denied']);
  };
}
