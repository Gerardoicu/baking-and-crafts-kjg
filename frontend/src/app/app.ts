import { Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { ApplicationRole } from './auth/application-role';
import { AuthService } from './auth/auth.service';
import { APPLICATION_NAVIGATION_GROUPS } from './shell/application-navigation';

const APPLICATION_NAME = 'Agenda KJG' as const;
const BUSINESS_DISPLAY_NAME = 'KJG Repostería y Manualidades' as const;

@Component({
  selector: 'app-root',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly applicationName = APPLICATION_NAME;
  protected readonly businessDisplayName = BUSINESS_DISPLAY_NAME;
  protected readonly navigationGroups = APPLICATION_NAVIGATION_GROUPS;
  protected readonly mobileNavigationOpen = signal(false);
  protected readonly initialized = computed(() => this.authService.initialized());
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
}
