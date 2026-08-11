import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { ApplicationRole } from './auth/application-role';
import { AuthService } from './auth/auth.service';
import { APPLICATION_NAVIGATION_GROUPS } from './shell/application-navigation';
import { BackendLoadingService } from './shell/backend-loading.service';
import { LoadingIndicator } from './shell/loading-indicator';

const APPLICATION_NAME = 'Agenda KJG' as const;
const BUSINESS_DISPLAY_NAME = 'KJG Repostería y Manualidades' as const;

const TOOLBAR_DATE_FORMAT = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'long',
  weekday: 'long',
  year: 'numeric',
});
const TOOLBAR_TIME_FORMAT = new Intl.DateTimeFormat('es-MX', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

@Component({
  selector: 'app-root',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    NgTemplateOutlet,
    LoadingIndicator,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly backendLoadingService = inject(BackendLoadingService);
  private readonly router = inject(Router);
  private readonly clockInterval = window.setInterval(() => {
    this.currentDateTime.set(new Date());
  }, 1000);

  protected readonly applicationName = APPLICATION_NAME;
  protected readonly businessDisplayName = BUSINESS_DISPLAY_NAME;
  protected readonly navigationGroups = APPLICATION_NAVIGATION_GROUPS;
  protected readonly mobileNavigationOpen = signal(false);
  protected readonly currentDateTime = signal(new Date());
  protected readonly toolbarDate = computed(() => TOOLBAR_DATE_FORMAT.format(this.currentDateTime()));
  protected readonly toolbarTime = computed(() => TOOLBAR_TIME_FORMAT.format(this.currentDateTime()));
  protected readonly initialized = computed(() => this.authService.initialized());
  protected readonly backendLoading = computed(() => this.backendLoadingService.visible());
  protected readonly backendLoadingFading = computed(() => this.backendLoadingService.fading());
  protected readonly isAuthenticated = computed(() => this.authService.isAuthenticated());
  protected readonly isAdmin = computed(() => this.authService.hasRole(ApplicationRole.ADMIN));

  protected openMobileNavigation(): void {
    this.mobileNavigationOpen.set(true);
  }

  protected closeMobileNavigation(): void {
    this.mobileNavigationOpen.set(false);
  }

  protected logout(): void {
    this.closeMobileNavigation();
    this.authService.logout().subscribe(() => {
      void this.router.navigateByUrl('/iniciar-sesion');
    });
  }

  ngOnDestroy(): void {
    window.clearInterval(this.clockInterval);
  }
}
