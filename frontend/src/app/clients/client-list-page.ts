import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';

import { ClientApi } from './client-api';
import { ClientActiveState, ClientPageResponse, ClientSummaryResponse } from './client.models';
import { LoadingIndicator } from '../shell/loading-indicator';

const INITIAL_PAGE: ClientPageResponse = {
  items: [],
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
};

@Component({
  selector: 'app-client-list-page',
  imports: [
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    LoadingIndicator,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './client-list-page.html',
  styleUrl: './client-list-page.scss',
})
export class ClientListPage {
  private readonly api = inject(ClientApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly activeStateControl = new FormControl<ClientActiveState>('ACTIVE', { nonNullable: true });
  protected readonly page = signal<ClientPageResponse>(INITIAL_PAGE);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);

  constructor() {
    this.reload();
    this.searchControl.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => this.reload());
    this.activeStateControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.reload());
  }

  protected previousPage(): void {
    if (this.page().page > 0) {
      this.reload(this.page().page - 1);
    }
  }

  protected nextPage(): void {
    if (this.page().page + 1 < this.page().totalPages) {
      this.reload(this.page().page + 1);
    }
  }

  protected toggleActive(client: ClientSummaryResponse): void {
    const request$ = client.active
      ? this.api.deactivateClient(client.id)
      : this.api.reactivateClient(client.id);

    request$.subscribe(() => this.reload(this.page().page));
  }

  private reload(page = 0): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.api.listClients({
      search: this.searchControl.value,
      activeState: this.activeStateControl.value,
      page,
      size: 20,
    }).pipe(
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (clients) => this.page.set(clients),
      error: () => this.loadError.set(true),
    });
  }
}
