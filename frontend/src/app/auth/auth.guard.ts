import { inject } from '@angular/core';
import { CanActivateFn, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { ApplicationRole } from './application-role';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  return authService.isAuthenticated() ? true : loginRedirect(state);
};

export function roleGuard(role: ApplicationRole): CanActivateFn {
  return (_route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);
    if (!authService.isAuthenticated()) {
      return loginRedirect(state);
    }
    return authService.hasRole(role) ? true : router.createUrlTree(['/sin-acceso']);
  };
}

function loginRedirect(state: RouterStateSnapshot): UrlTree {
  const router = inject(Router);
  return router.createUrlTree(['/iniciar-sesion'], {
    queryParams: { returnUrl: safeReturnUrl(state.url) },
  });
}

export function safeReturnUrl(value: string | null | undefined): string {
  if (value === undefined || value === null || value === '' || value.startsWith('//')) {
    return '/';
  }
  if (!value.startsWith('/')) {
    return '/';
  }
  return value.startsWith('/iniciar-sesion') ? '/' : value;
}
