import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { QuotationApi } from './quotation-api';
import { QuotationPageResponse, QuotationSummaryResponse } from './quotation.models';
import { LoadingIndicator } from '../shell/loading-indicator';

const INITIAL_PAGE: QuotationPageResponse = {
  items: [],
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
};

@Component({
  selector: 'app-quotation-list-page',
  imports: [CurrencyPipe, DatePipe, LoadingIndicator, MatButtonModule, MatIconModule, MatTooltipModule, RouterLink],
  templateUrl: './quotation-list-page.html',
  styleUrl: './quotation-list-page.scss',
})
export class QuotationListPage {
  private readonly api = inject(QuotationApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  protected readonly page = signal<QuotationPageResponse>(INITIAL_PAGE);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly actionError = signal(false);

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

  protected createQuotation(): void {
    void this.router.navigateByUrl('/cotizaciones/nueva');
  }

  protected dateLabel(quotation: QuotationSummaryResponse): string {
    return quotation.latestIssuedAt === null ? 'Actualizada' : 'Expedida';
  }

  protected dateValue(quotation: QuotationSummaryResponse): string {
    return quotation.latestIssuedAt ?? quotation.updatedAt;
  }

  protected downloadPdf(quotation: QuotationSummaryResponse): void {
    if (quotation.quotationNumber === null || quotation.latestIssuedVersionId === null || quotation.latestIssuedRevision === null) {
      return;
    }
    this.actionError.set(false);
    this.api.downloadPdf(quotation.id, quotation.latestIssuedVersionId, quotation.quotationNumber, quotation.latestIssuedRevision).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (download) => {
        const url = URL.createObjectURL(download.blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = download.filename;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.actionError.set(true),
    });
  }

  protected shareByWhatsApp(quotation: QuotationSummaryResponse): void {
    if (quotation.latestIssuedVersionId === null) {
      return;
    }
    this.actionError.set(false);
    this.api.share(quotation.id, quotation.latestIssuedVersionId).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (share) => openExternalUrl(share.whatsappUrl),
      error: () => this.actionError.set(true),
    });
  }

  protected createRevision(quotation: QuotationSummaryResponse): void {
    this.actionError.set(false);
    this.api.createRevision(quotation.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (draft) => void this.router.navigateByUrl(`/cotizaciones/${draft.id}/editar`),
      error: () => this.actionError.set(true),
    });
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

function openExternalUrl(url: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener';
  anchor.click();
}
