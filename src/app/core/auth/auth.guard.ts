import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthStore } from './auth.store';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const authService = inject(AuthService);
  const router = inject(Router);

  if (store.isAuthenticated() && !authService.isSessionExpired()) {
    return true;
  }
  return router.createUrlTree(['/login']);
};
