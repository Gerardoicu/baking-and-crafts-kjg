import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import { AuthService } from './auth.service';

@Component({
  selector: 'app-access-denied-page',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <section class="access-denied" aria-labelledby="access-denied-title">
      <p>Acceso no disponible</p>
      <h1 id="access-denied-title">Tu cuenta no tiene permisos administrativos.</h1>
      <span>Esta versión solo incluye herramientas internas para administración.</span>
      <button mat-flat-button type="button" (click)="logout()">
        <mat-icon aria-hidden="true">logout</mat-icon>
        <span>Cerrar sesión</span>
      </button>
    </section>
  `,
  styles: `
    .access-denied {
      display: grid;
      gap: 14px;
      max-width: 680px;
      min-height: 100dvh;
      align-content: center;
      margin: 0 auto;
      padding: 32px 20px;
    }

    .access-denied p,
    .access-denied h1,
    .access-denied span {
      margin: 0;
    }

    .access-denied p {
      color: var(--mat-sys-primary);
      font: var(--mat-sys-label-large);
    }

    .access-denied h1 {
      color: var(--mat-sys-on-surface);
      font: var(--mat-sys-headline-medium);
    }

    .access-denied span {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-large);
    }

    .access-denied button {
      justify-self: start;
    }
  `,
})
export class AccessDeniedPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected logout(): void {
    this.authService.logout().subscribe(() => {
      void this.router.navigateByUrl('/iniciar-sesion');
    });
  }
}
