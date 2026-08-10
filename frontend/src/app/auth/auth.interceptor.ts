import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { safeReturnUrl } from './auth.guard';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (!isProtectedApiRequest(request)) {
    return next(request);
  }

  return authService.refreshIfNeeded().pipe(
    switchMap((accessToken) => {
      const authorizedRequest = accessToken === null ? request : withBearerToken(request, accessToken);
      return next(authorizedRequest).pipe(
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 401 && accessToken !== null) {
            return authService.refresh().pipe(
              switchMap((response) => next(withBearerToken(request, response.accessToken))),
              catchError((refreshError: unknown) => {
                navigateToLogin(authService, router);
                return throwError(() => refreshError);
              })
            );
          }
          return throwError(() => error);
        })
      );
    }),
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        navigateToLogin(authService, router);
      }
      return throwError(() => error);
    })
  );
};

function isProtectedApiRequest(request: HttpRequest<unknown>): boolean {
  return request.url.startsWith('/api/v1/') && !isAuthEndpoint(request.url);
}

function isAuthEndpoint(url: string): boolean {
  return [
    '/api/v1/auth/csrf',
    '/api/v1/auth/login',
    '/api/v1/auth/refresh',
    '/api/v1/auth/logout'
  ].includes(url);
}

function withBearerToken(request: HttpRequest<unknown>, accessToken: string): HttpRequest<unknown> {
  return request.clone({
    setHeaders: {
      Authorization: `Bearer ${accessToken}`
    }
  });
}

function navigateToLogin(authService: AuthService, router: Router): void {
  authService.clear();
  void router.navigate(['/iniciar-sesion'], {
    queryParams: { returnUrl: safeReturnUrl(router.url) },
  });
}
