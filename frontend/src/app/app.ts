import { Component, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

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
  protected readonly applicationName = APPLICATION_NAME;
  protected readonly businessDisplayName = BUSINESS_DISPLAY_NAME;
  protected readonly navigationGroups = APPLICATION_NAVIGATION_GROUPS;
  protected readonly mobileNavigationOpen = signal(false);

  protected openMobileNavigation(): void {
    this.mobileNavigationOpen.set(true);
  }

  protected closeMobileNavigation(): void {
    this.mobileNavigationOpen.set(false);
  }
}
