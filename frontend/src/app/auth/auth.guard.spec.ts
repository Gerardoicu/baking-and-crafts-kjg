import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ApplicationRole } from './application-role';
import { authGuard, roleGuard } from './auth.guard';
import { AuthService } from './auth.service';

@Component({
  standalone: true,
  template: ''
})
class EmptyRouteComponent {}

describe('auth guards', () => {
  let authService: AuthService;
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: EmptyRouteComponent },
          { path: 'iniciar-sesion', component: EmptyRouteComponent },
          { path: 'sin-acceso', component: EmptyRouteComponent },
          { path: 'protected', component: EmptyRouteComponent, canActivate: [authGuard] },
          { path: 'admin', component: EmptyRouteComponent, canActivate: [roleGuard(ApplicationRole.ADMIN)] }
        ]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    TestBed.inject(HttpClient);
    authService = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('redirects anonymous users to the fixed safe route', async () => {
    const result = await router.navigateByUrl('/protected');

    expect(result).toBe(true);
    expect(router.url).toBe('/iniciar-sesion?returnUrl=%2Fprotected');
  });

  it('allows authenticated users through the auth guard', async () => {
    authenticate([ApplicationRole.USER]);

    const result = await router.navigateByUrl('/protected');

    expect(result).toBe(true);
    expect(router.url).toBe('/protected');
  });

  it('sends authenticated users without the configured ApplicationRole to insufficient access', async () => {
    authenticate([ApplicationRole.USER]);

    const denied = await router.navigateByUrl('/admin');

    expect(denied).toBe(true);
    expect(router.url).toBe('/sin-acceso');

    authenticate([ApplicationRole.ADMIN]);
    const allowed = await router.navigateByUrl('/admin');

    expect(allowed).toBe(true);
    expect(router.url).toBe('/admin');
  });

  it('uses a safe internal return URL for login redirects', async () => {
    await router.navigateByUrl('/iniciar-sesion?returnUrl=https:%2F%2Fevil.example');
    const result = await router.navigateByUrl('/protected');

    expect(result).toBe(true);
    expect(router.url).toBe('/iniciar-sesion?returnUrl=%2Fprotected');
  });

  function authenticate(roles: readonly ApplicationRole[]): void {
    authService.login({ email: 'user@example.com', password: 'secret' }).subscribe();
    httpTesting.expectOne('/api/v1/auth/csrf').flush(null);
    httpTesting.expectOne('/api/v1/auth/login').flush({
      accessToken: 'access-token',
      accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      user: {
        id: '8e31c835-756d-4609-a6d2-bf20d1505be3',
        email: 'user@example.com',
        roles
      }
    });
  }
});
