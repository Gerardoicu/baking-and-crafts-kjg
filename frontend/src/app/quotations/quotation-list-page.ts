import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { QuotationApi } from './quotation-api';
import { QuotationPageResponse } from './quotation.models';

const INITIAL_PAGE: QuotationPageResponse = {
  items: [],
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
};

@Component({
  selector: 'app-quotation-list-page',
  imports: [DatePipe, MatButtonModule, MatIconModule, RouterLink],
  templateUrl: './quotation-list-page.html',
  styleUrl: './quotation-list-page.scss',
})
export class QuotationListPage {
  private readonly api = inject(QuotationApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly page = signal<QuotationPageResponse>(INITIAL_PAGE);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);

  constructor() {
    this.reload();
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

  private reload(page = 0): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.api.listQuotations('', page).pipe(
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (quotations) => this.page.set(quotations),
      error: () => this.loadError.set(true),
    });
  }
}
