import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, of, switchMap } from 'rxjs';

import { ClientApi } from '../clients/client-api';
import { ClientSummaryResponse } from '../clients/client.models';
import { ProductCatalogApi } from '../products/product-catalog-api';
import { ProductDetailResponse, ProductSummaryResponse } from '../products/product.models';
import { QuotationApi } from './quotation-api';
import { QuotationDetailResponse, QuotationDraftLineRequest, QuotationShareResponse } from './quotation.models';

interface EditableQuotationLine extends QuotationDraftLineRequest {
  productName: string;
  presentationLabel: string;
  currentPrice: number;
}

@Component({
  selector: 'app-quotation-editor-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './quotation-editor-page.html',
  styleUrl: './quotation-editor-page.scss',
})
export class QuotationEditorPage {
  private readonly quotations = inject(QuotationApi);
  private readonly clients = inject(ClientApi);
  private readonly products = inject(ProductCatalogApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly currentQuotationId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  protected readonly isEditing = this.currentQuotationId() !== null;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly saveError = signal(false);
  protected readonly actionMessage = signal('');
  protected readonly clientsPage = signal<readonly ClientSummaryResponse[]>([]);
  protected readonly productsPage = signal<readonly ProductSummaryResponse[]>([]);
  protected readonly selectedProduct = signal<ProductDetailResponse | null>(null);
  protected readonly quotation = signal<QuotationDetailResponse | null>(null);
  protected readonly lines = signal<readonly EditableQuotationLine[]>([]);
  protected readonly share = signal<QuotationShareResponse | null>(null);
  protected readonly downloadError = signal(false);
  protected readonly isIssued = computed(() => this.quotation()?.status === 'ISSUED');
  protected readonly form = this.formBuilder.group({
    clientId: ['', [Validators.required]],
    validityDays: [5, [Validators.required, Validators.min(1), Validators.max(90)]],
    depositPercent: [50, [Validators.required, Validators.min(0), Validators.max(100)]],
    notes: ['', [Validators.maxLength(1000)]],
  });
  protected readonly lineForm = this.formBuilder.group({
    productId: ['', [Validators.required]],
    presentationId: ['', [Validators.required]],
    quantity: [1, [Validators.required, Validators.min(1)]],
    customizationNote: ['', [Validators.maxLength(500)]],
  });

  constructor() {
    forkJoin({
      clients: this.clients.listClients({ search: '', activeState: 'ACTIVE', page: 0, size: 100 }),
      products: this.products.listProducts({ search: '', familyId: '', activeState: 'ACTIVE', page: 0, size: 100, sort: 'NAME' }),
      quotation: this.currentQuotationId() === null ? of(null) : this.quotations.findQuotation(this.currentQuotationId()!),
    }).pipe(
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: ({ clients, products, quotation }) => {
        this.clientsPage.set(clients.items);
        this.productsPage.set(products.items);
        if (quotation !== null) {
          this.applyQuotation(quotation);
        }
      },
      error: () => this.saveError.set(true),
    });
  }

  protected loadProduct(): void {
    const productId = this.lineForm.controls.productId.value;
    if (productId === '') {
      this.selectedProduct.set(null);
      return;
    }
    this.products.findProduct(productId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (product) => this.selectedProduct.set(product),
      error: () => this.saveError.set(true),
    });
  }

  protected addLine(): void {
    const product = this.selectedProduct();
    if (product === null || this.lineForm.invalid) {
      this.lineForm.markAllAsTouched();
      return;
    }
    const presentation = product.presentations.find((candidate) => candidate.id === this.lineForm.controls.presentationId.value);
    if (presentation === undefined || !presentation.active) {
      this.saveError.set(true);
      return;
    }
    this.lines.update((current) => [
      ...current,
      {
        presentationId: presentation.id,
        productName: product.name,
        presentationLabel: presentation.label,
        currentPrice: Number(presentation.currentPrice),
        quantity: this.lineForm.controls.quantity.value,
        customizationNote: this.lineForm.controls.customizationNote.value.trim() || null,
      },
    ]);
    this.lineForm.reset({ productId: '', presentationId: '', quantity: 1, customizationNote: '' });
    this.selectedProduct.set(null);
  }

  protected removeLine(index: number): void {
    this.lines.update((current) => current.filter((_, candidateIndex) => candidateIndex !== index)
      .map((line) => ({ ...line })));
  }

  protected saveDraft(): void {
    if (this.isIssued()) {
      this.saveError.set(true);
      return;
    }
    if (this.form.invalid || this.lines().length === 0 || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const request = this.request();
    this.saving.set(true);
    this.saveError.set(false);
    of(this.currentQuotationId()).pipe(
      switchMap((id) => id === null ? this.quotations.createQuotation(request) : this.quotations.updateDraft(id, request)),
      finalize(() => this.saving.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (quotation) => {
        this.applyQuotation(quotation);
        if (this.currentQuotationId() === null) {
          this.currentQuotationId.set(quotation.id);
          void this.router.navigateByUrl(`/cotizaciones/${quotation.id}/editar`, { replaceUrl: true });
        }
        this.actionMessage.set('Borrador guardado.');
      },
      error: () => this.saveError.set(true),
    });
  }

  protected issue(): void {
    const quotation = this.quotation();
    if (quotation === null) {
      this.saveDraft();
      return;
    }
    this.quotations.issue(quotation.id).pipe(
      switchMap(() => this.quotations.findQuotation(quotation.id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => {
        this.applyQuotation(updated);
        this.lines.set([]);
        this.actionMessage.set('Cotización emitida.');
      },
      error: () => this.saveError.set(true),
    });
  }

  protected newRevision(): void {
    const quotation = this.quotation();
    if (quotation === null) {
      return;
    }
	this.quotations.createRevision(quotation.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.applyQuotation(updated);
        this.actionMessage.set('Nueva revisión en borrador creada.');
      },
      error: () => this.saveError.set(true),
    });
  }

  protected prepareShare(versionId: string): void {
    const quotation = this.quotation();
    if (quotation === null) {
      return;
    }
    this.quotations.share(quotation.id, versionId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (share) => this.share.set(share),
      error: () => this.saveError.set(true),
    });
  }

  protected downloadPdf(versionId: string, quotationNumber: string, revision: number): void {
    const quotation = this.quotation();
    if (quotation === null) {
      return;
    }
    this.downloadError.set(false);
    this.quotations.downloadPdf(quotation.id, versionId, quotationNumber, revision).pipe(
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
      error: () => this.downloadError.set(true),
    });
  }

  private request() {
    const value = this.form.getRawValue();
    return {
      clientId: value.clientId,
      validityDays: value.validityDays,
      depositPercent: value.depositPercent,
      notes: value.notes.trim() || null,
      lines: this.lines().map((line) => ({
        presentationId: line.presentationId,
        quantity: line.quantity,
        customizationNote: line.customizationNote,
      })),
    };
  }

  private applyQuotation(quotation: QuotationDetailResponse): void {
    this.quotation.set(quotation);
    this.form.setValue({
      clientId: quotation.clientId,
      validityDays: quotation.draftValidityDays,
      depositPercent: Number(quotation.draftDepositPercent),
      notes: quotation.draftNotes ?? '',
    });
    this.lines.set(quotation.draftLines.map((line) => ({
      presentationId: line.presentationId,
      productName: line.productName,
      presentationLabel: line.presentationLabel,
      currentPrice: Number(line.currentPrice),
      quantity: line.quantity,
      customizationNote: line.customizationNote,
    })));
  }
}
