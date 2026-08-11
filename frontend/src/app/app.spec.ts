import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { App } from './app';
import { ApplicationRole } from './auth/application-role';
import { AuthService } from './auth/auth.service';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.restoreAllMocks();
  });

  it('renders only a neutral loading state before authentication initialization completes', async () => {
    const fixture = TestBed.createComponent(App);

    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('Cargando sesi');
    expect(compiled.querySelector('.app-toolbar')).toBeNull();
    expect(compiled.querySelector('.desktop-sidebar')).toBeNull();
    expect(compiled.querySelector('.section-link')).toBeNull();
  });

  it('redirects anonymous navigation to Inicio toward login without rendering administrative cards', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    TestBed.inject(AuthService).markInitializedAnonymous();

    await router.navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(router.url).toBe('/iniciar-sesion?returnUrl=%2F');
    expect(compiled.querySelector('.app-toolbar')).toBeNull();
    expect(compiled.querySelector('.desktop-sidebar')).toBeNull();
    expect(compiled.querySelector('.section-link')).toBeNull();
    expect(compiled.textContent).toContain('Iniciar sesi');
  });

  it('keeps login visually independent from the administrative shell', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    TestBed.inject(AuthService).markInitializedAnonymous();

    await router.navigateByUrl('/iniciar-sesion');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.app-frame')).toBeNull();
    expect(compiled.querySelector('.app-toolbar')).toBeNull();
    expect(compiled.querySelector('.desktop-sidebar')).toBeNull();
    expect(compiled.textContent).toContain('Iniciar sesi');
    expect(compiled.textContent).not.toContain('Cotizaciones');
    expect(compiled.textContent).not.toContain('Productos');
  });

  it('renders the complete menu and home for an authenticated ADMIN navigating to Inicio', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    authenticate([ApplicationRole.ADMIN]);

    await router.navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(router.url).toBe('/');
    expect(compiled.querySelector('.app-toolbar')).not.toBeNull();
    expect(compiled.querySelector('.toolbar-clock')?.textContent).toContain(':');
    expect(compiled.querySelector('.desktop-sidebar')).not.toBeNull();
    expect(compiled.querySelector('main h1')?.textContent).toContain('Agenda KJG');
    expect(compiled.textContent).toContain('Cerrar sesión');
    expect(compiled.textContent).toContain('Cotizaciones');
    expect(compiled.textContent).toContain('Productos');
    expect(compiled.querySelectorAll('.section-link').length).toBeGreaterThan(0);
  });

  it('restores an ADMIN session after page reload and renders the administrative shell', async () => {
    const authService = TestBed.inject(AuthService);
    const httpTesting = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    authService.initialize().subscribe();
    httpTesting.expectOne('/api/v1/auth/csrf').flush(null);
    httpTesting.expectOne('/api/v1/auth/refresh').flush(authResponse([ApplicationRole.ADMIN]));

    await router.navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(router.url).toBe('/');
    expect(compiled.querySelector('.desktop-sidebar')).not.toBeNull();
    expect(compiled.textContent).toContain('Cotizaciones');
    expect(compiled.textContent).toContain('Productos');
  });

  it('redirects to login when session restoration fails', async () => {
    const authService = TestBed.inject(AuthService);
    const httpTesting = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    authService.initialize().subscribe();
    httpTesting.expectOne('/api/v1/auth/csrf').flush(null);
    httpTesting.expectOne('/api/v1/auth/refresh').flush({}, { status: 401, statusText: 'Unauthorized' });

    await router.navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(router.url).toBe('/iniciar-sesion?returnUrl=%2F');
    expect(compiled.querySelector('.section-link')).toBeNull();
    expect(compiled.textContent).toContain('Iniciar sesi');
  });

  it('marks the active navigation item for an ADMIN route', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    authenticate([ApplicationRole.ADMIN]);

    await router.navigateByUrl('/pedidos');
    await fixture.whenStable();
    fixture.detectChanges();

    const activeLinks = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.navigation-link--active'));

    expect(activeLinks.some((link) => link.textContent?.includes('Pedidos'))).toBe(true);
  });

  it('keeps closed mobile drawer navigation out of the DOM and opens it from accessible ADMIN controls', async () => {
    const fixture = TestBed.createComponent(App);
    authenticate([ApplicationRole.ADMIN]);
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const openButton = compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Abrir navegación principal"]',
    );

    expect(openButton).not.toBeNull();
    expect(openButton?.getAttribute('aria-expanded')).toBe('false');
    expect(compiled.querySelector('.mobile-drawer')).toBeNull();
    expect(compiled.querySelector('.mobile-drawer .navigation-link')).toBeNull();

    openButton?.click();
    fixture.detectChanges();

    const openDrawer = compiled.querySelector('.mobile-drawer');

    expect(openButton?.getAttribute('aria-expanded')).toBe('true');
    expect(openDrawer).not.toBeNull();
    expect(openDrawer?.querySelector('.navigation-link')?.textContent).toContain('Inicio');

    compiled
      .querySelector<HTMLButtonElement>('button[aria-label="Cerrar navegación principal"]')
      ?.click();
    fixture.detectChanges();

    expect(openButton?.getAttribute('aria-expanded')).toBe('false');
    expect(compiled.querySelector('.mobile-drawer')).toBeNull();
  });

  it('does not expose administrator navigation or cards for authenticated USER accounts', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    authenticate([ApplicationRole.USER]);

    await router.navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(router.url).toBe('/sin-acceso');
    expect(compiled.querySelector('.app-toolbar')).not.toBeNull();
    expect(compiled.querySelector('.desktop-sidebar')).toBeNull();
    expect(compiled.querySelector('.section-link')).toBeNull();
    expect(compiled.textContent).toContain('Tu cuenta no tiene permisos administrativos.');
    expect(compiled.textContent).not.toContain('Cotizaciones');
    expect(compiled.textContent).not.toContain('Productos');
  });

  it('clears the shell session and navigates to login when logout request fails', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    authenticate([ApplicationRole.ADMIN]);

    await router.navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.session-action')?.click();
    TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/csrf').flush(null);
    TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/logout')
      .flush({}, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(router.url).toBe('/iniciar-sesion');
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
  });

  function authenticate(roles: readonly ApplicationRole[]): void {
    const authService = TestBed.inject(AuthService);
    const httpTesting = TestBed.inject(HttpTestingController);
    authService.login({ email: 'user@example.com', password: 'secret' }).subscribe();
    httpTesting.expectOne('/api/v1/auth/csrf').flush(null);
    httpTesting.expectOne('/api/v1/auth/login').flush(authResponse(roles));
  }

  function authResponse(roles: readonly ApplicationRole[]) {
    return {
      accessToken: 'access-token',
      accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      user: {
        id: '8e31c835-756d-4609-a6d2-bf20d1505be3',
        email: 'user@example.com',
        roles,
      },
    };
  }
});
