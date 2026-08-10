import { provideRouter, Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { App } from './app';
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
  });

  it('renders the branded application shell and grouped navigation', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.toolbar-title')?.textContent).toContain('Agenda KJG');
    expect(compiled.textContent).toContain('KJG Repostería y Manualidades');
    expect(compiled.textContent).toContain('Ventas');
    expect(compiled.textContent).toContain('Catálogo y costos');
    expect(compiled.textContent).toContain('Calendario y recordatorios');
  });

  it('marks the active navigation item for the current route', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/clientes');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const activeLinks = Array.from(compiled.querySelectorAll('.navigation-link--active'));

    expect(activeLinks.some((link) => link.textContent?.includes('Clientes'))).toBe(true);
  });

  it('keeps closed mobile drawer navigation out of the DOM and opens it from accessible controls', async () => {
    const fixture = TestBed.createComponent(App);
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

  it('renders a coming-soon section through the real router outlet', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/pedidos');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('main h1')?.textContent).toContain('Pedidos');
    expect(compiled.textContent).toContain('Próximamente');
    expect(compiled.textContent).toContain('Organizará pedidos confirmados');
  });

  it('redirects unknown routes to Inicio through the real router outlet', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/ruta-desconocida');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(router.url).toBe('/');
    expect(compiled.querySelector('main h1')?.textContent).toContain('Agenda KJG');
    expect(compiled.textContent).toContain('KJG Repostería y Manualidades');
  });
});
