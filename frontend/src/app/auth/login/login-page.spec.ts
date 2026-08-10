import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { ApplicationRole } from '../application-role';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([
          { path: '', component: LoginPage },
          { path: 'iniciar-sesion', component: LoginPage },
          { path: 'productos', component: LoginPage },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('submits credentials and follows a safe internal return route', async () => {
    await router.navigateByUrl('/iniciar-sesion?returnUrl=%2Fproductos');
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();

    fixture.componentInstance['form'].setValue({
      email: 'admin@example.com',
      password: 'secret',
    });
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    httpTesting.expectOne('/api/v1/auth/csrf').flush(null);
    httpTesting.expectOne('/api/v1/auth/login').flush({
      accessToken: 'token',
      accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      user: {
        id: '76cf3145-13c5-4eb5-a7fa-39999d22f1de',
        email: 'admin@example.com',
        roles: [ApplicationRole.ADMIN],
      },
    });

    await fixture.whenStable();

    expect(router.url).toBe('/productos');
  });

  it('falls back to Inicio when the return route is external', async () => {
    await router.navigateByUrl('/iniciar-sesion?returnUrl=https:%2F%2Fevil.example');
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();

    fixture.componentInstance['form'].setValue({
      email: 'admin@example.com',
      password: 'secret',
    });
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    httpTesting.expectOne('/api/v1/auth/csrf').flush(null);
    httpTesting.expectOne('/api/v1/auth/login').flush({
      accessToken: 'token',
      accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      user: {
        id: '76cf3145-13c5-4eb5-a7fa-39999d22f1de',
        email: 'admin@example.com',
        roles: [ApplicationRole.ADMIN],
      },
    });

    await fixture.whenStable();

    expect(router.url).toBe('/');
  });
});
