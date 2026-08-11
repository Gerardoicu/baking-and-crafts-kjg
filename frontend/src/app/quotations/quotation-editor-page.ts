import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, filter, finalize, forkJoin, of, switchMap, tap } from 'rxjs';

import { ClientApi } from '../clients/client-api';
import { ClientSummaryResponse } from '../clients/client.models';
import { ProductCatalogApi } from '../products/product-catalog-api';
import { ProductPresentationDialog } from '../products/product-presentation-dialog';
import { ProductQuickDialog } from '../products/product-quick-dialog';
import {
  ProductDetailResponse,
  ProductFamilyResponse,
  ProductPresentationRequest,
  ProductPresentationResponse,
  ProductSaveRequest,
  ProductSummaryResponse,
} from '../products/product.models';
import { QuotationApi, QuotationPdfDownload } from './quotation-api';
import { QuotationIssueConfirmationDialog } from './quotation-issue-confirmation-dialog';
import { QuotationDetailResponse, QuotationDraftLineRequest, QuotationShareResponse } from './quotation.models';
import { LoadingIndicator } from '../shell/loading-indicator';

interface EditableQuotationLine extends QuotationDraftLineRequest {
  productName: string;
  presentationLabel: string;
  quotedUnitPrice: number;
}

@Component({
  selector: 'app-quotation-editor-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    LoadingIndicator,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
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
  private readonly dialog = inject(MatDialog);
  private readonly currentQuotationId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  protected readonly isEditing = this.currentQuotationId() !== null;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly saveError = signal(false);
  protected readonly actionMessage = signal('');
  protected readonly clientsPage = signal<readonly ClientSummaryResponse[]>([]);
  protected readonly productsPage = signal<readonly ProductSummaryResponse[]>([]);
  protected readonly families = signal<readonly ProductFamilyResponse[]>([]);
  protected readonly selectedProduct = signal<ProductDetailResponse | null>(null);
  protected readonly selectedLinePresentationId = signal('');
  protected readonly selectedLinePresentation = computed(() => this.selectedProduct()?.presentations.find(
    (presentation) => presentation.id === this.selectedLinePresentationId(),
  ) ?? null);
  protected readonly editingLineIndex = signal<number | null>(null);
  protected readonly quotation = signal<QuotationDetailResponse | null>(null);
  protected readonly lines = signal<readonly EditableQuotationLine[]>([]);
  protected readonly draftLinesTotal = computed(() => this.lines().reduce(
    (total, line) => total + (line.quotedUnitPrice * line.quantity),
    0,
  ));
  protected readonly share = signal<QuotationShareResponse | null>(null);
  protected readonly downloadError = signal(false);
  protected readonly isIssued = computed(() => this.quotation()?.status === 'ISSUED');
  protected readonly form = this.formBuilder.group({
    clientId: ['', [Validators.required]],
    validityDays: [5, [Validators.required, Validators.min(1), Validators.max(90)]],
    expirationDate: [localDateAfterDays(5), [Validators.required]],
    depositPercent: [50, [Validators.required, Validators.min(0), Validators.max(100)]],
    notes: ['', [Validators.maxLength(1000)]],
  });
  protected readonly lineForm = this.formBuilder.group({
    productId: ['', [Validators.required]],
    presentationId: ['', [Validators.required]],
    quantity: [1, [Validators.required, Validators.min(1)]],
    customizationNote: ['', [Validators.maxLength(500)]],
  });
  protected readonly lineEditForm = this.formBuilder.group({
    quantity: [1, [Validators.required, Validators.min(1)]],
    customizationNote: ['', [Validators.maxLength(500)]],
  });

  constructor() {
    this.lineForm.controls.presentationId.valueChanges.pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((presentationId) => this.selectedLinePresentationId.set(presentationId));

    forkJoin({
      clients: this.clients.listClients({ search: '', activeState: 'ACTIVE', page: 0, size: 100 }),
      families: this.products.listFamilies(),
      products: this.products.listProducts({ search: '', familyId: '', activeState: 'ACTIVE', page: 0, size: 100, sort: 'NAME' }),
      quotation: this.currentQuotationId() === null ? of(null) : this.quotations.findQuotation(this.currentQuotationId()!),
    }).pipe(
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: ({ clients, families, products, quotation }) => {
        this.clientsPage.set(clients.items);
        this.families.set(families);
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
      this.lineForm.controls.presentationId.setValue('');
      return;
    }
    this.products.findProduct(productId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (product) => {
        this.selectedProduct.set(product);
        this.lineForm.controls.presentationId.setValue('');
      },
      error: () => this.saveError.set(true),
    });
  }

  protected createLineProduct(): void {
    this.dialog.open<ProductQuickDialog, { product: null; families: readonly ProductFamilyResponse[] }, ProductSaveRequest>(
      ProductQuickDialog,
      { data: { product: null, families: this.families() }, width: 'min(540px, calc(100vw - 32px))' },
    ).afterClosed().pipe(
      filter((request): request is ProductSaveRequest => request !== undefined),
      switchMap((request) => this.products.createProduct(request)),
      switchMap((product) => this.refreshProducts(product.id).pipe(tap(() => {
        this.selectedProduct.set(product);
        this.lineForm.controls.productId.setValue(product.id);
        this.lineForm.controls.presentationId.setValue('');
      }))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      error: () => this.saveError.set(true),
    });
  }

  protected editLineProduct(): void {
    const productId = this.lineForm.controls.productId.value;
    const product = this.selectedProduct();
    if (productId === '' || product === null) {
      return;
    }
    this.dialog.open<ProductQuickDialog, { product: ProductDetailResponse; families: readonly ProductFamilyResponse[] }, ProductSaveRequest>(
      ProductQuickDialog,
      { data: { product, families: this.families() }, width: 'min(540px, calc(100vw - 32px))' },
    ).afterClosed().pipe(
      filter((request): request is ProductSaveRequest => request !== undefined),
      switchMap((request) => this.products.updateProduct(productId, request)),
      switchMap((updated) => this.refreshProducts(updated.id).pipe(tap(() => {
        this.selectedProduct.set(updated);
        this.lineForm.controls.productId.setValue(updated.id);
      }))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      error: () => this.saveError.set(true),
    });
  }

  protected createLinePresentation(): void {
    const product = this.selectedProduct();
    if (product === null) {
      return;
    }

    this.dialog.open<ProductPresentationDialog, { presentation: null }, ProductPresentationRequest>(
      ProductPresentationDialog,
      { data: { presentation: null }, width: 'min(420px, calc(100vw - 32px))' },
    ).afterClosed().pipe(
      filter((request): request is ProductPresentationRequest => request !== undefined),
      switchMap((request) => this.products.createPresentation(product.id, request)),
      switchMap((presentation) => this.refreshSelectedProduct(product.id, presentation.id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      error: () => this.saveError.set(true),
    });
  }

  protected editLinePresentation(): void {
    const product = this.selectedProduct();
    const presentation = this.selectedLinePresentation();
    if (product === null || presentation === null) {
      return;
    }

    this.dialog.open<ProductPresentationDialog, { presentation: ProductPresentationResponse }, ProductPresentationRequest>(
      ProductPresentationDialog,
      { data: { presentation }, width: 'min(420px, calc(100vw - 32px))' },
    ).afterClosed().pipe(
      filter((request): request is ProductPresentationRequest => request !== undefined),
      switchMap((request) => this.products.updatePresentation(product.id, presentation.id, request)),
      switchMap((updated) => this.refreshSelectedProduct(product.id, updated.id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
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
        id: null,
        presentationId: presentation.id,
        productName: product.name,
        presentationLabel: presentation.label,
        quotedUnitPrice: Number(presentation.currentPrice),
        quantity: this.lineForm.controls.quantity.value,
        customizationNote: this.lineForm.controls.customizationNote.value.trim() || null,
      },
    ]);
    this.lineForm.reset({ productId: '', presentationId: '', quantity: 1, customizationNote: '' });
    this.selectedProduct.set(null);
    this.cancelLineEdit();
  }

  protected startLineEdit(index: number): void {
    const line = this.lines()[index];
    if (line === undefined) {
      return;
    }
    this.editingLineIndex.set(index);
    this.lineEditForm.setValue({
      quantity: line.quantity,
      customizationNote: line.customizationNote ?? '',
    });
  }

  protected saveLineEdit(): void {
    const index = this.editingLineIndex();
    if (index === null || this.lineEditForm.invalid) {
      this.lineEditForm.markAllAsTouched();
      return;
    }
    const value = this.lineEditForm.getRawValue();
    this.lines.update((current) => current.map((line, candidateIndex) => {
      if (candidateIndex !== index) {
        return line;
      }
      return {
        ...line,
        quantity: value.quantity,
        customizationNote: value.customizationNote.trim() || null,
      };
    }));
    this.cancelLineEdit();
  }

  protected cancelLineEdit(): void {
    this.editingLineIndex.set(null);
    this.lineEditForm.reset({ quantity: 1, customizationNote: '' });
  }

  protected removeLine(index: number): void {
    this.lines.update((current) => current.filter((_, candidateIndex) => candidateIndex !== index)
      .map((line) => ({ ...line })));
    this.cancelLineEdit();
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
    this.dialog.open(QuotationIssueConfirmationDialog, { width: 'min(440px, calc(100vw - 32px))' }).afterClosed().pipe(
      filter((confirmed) => confirmed === true),
      switchMap(() => this.quotations.issue(quotation.id)),
      switchMap((version) => this.quotations.downloadPdf(
        quotation.id,
        version.id,
        version.quotationNumber,
        version.revision,
      ).pipe(
        tap((download) => triggerPdfDownload(download)),
        catchError(() => {
          this.downloadError.set(true);
          return of(null);
        }),
      )),
      switchMap(() => this.quotations.findQuotation(quotation.id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => {
        this.applyQuotation(updated);
        this.lines.set([]);
        this.actionMessage.set('Cotización expedida. PDF generado.');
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
    this.saveError.set(false);
    this.quotations.share(quotation.id, versionId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (share) => {
        this.share.set(share);
        openExternalUrl(share.whatsappUrl);
      },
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
      next: (download) => triggerPdfDownload(download),
      error: () => this.downloadError.set(true),
    });
  }

  private request() {
    const value = this.form.getRawValue();
    return {
      clientId: value.clientId,
      validityDays: daysUntil(value.expirationDate),
      depositPercent: value.depositPercent,
      notes: value.notes.trim() || null,
      lines: this.lines().map((line) => ({
        id: line.id,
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
      validityDays: quotation.validityDays,
      expirationDate: localDateAfterDays(quotation.validityDays),
      depositPercent: Number(quotation.depositPercent),
      notes: quotation.notes ?? '',
    });
    this.lines.set(quotation.draftLines.map((line) => ({
      id: line.id,
      presentationId: line.presentationId,
      productName: line.productName,
      presentationLabel: line.presentationLabel,
      quotedUnitPrice: Number(line.quotedUnitPrice),
      quantity: line.quantity,
      customizationNote: line.customizationNote,
    })));
    this.cancelLineEdit();
  }

  private refreshSelectedProduct(productId: string, selectedPresentationId: string): ReturnType<ProductCatalogApi['findProduct']> {
    return this.products.findProduct(productId).pipe(
      switchMap((product) => {
        this.selectedProduct.set(product);
        this.lineForm.controls.presentationId.setValue(selectedPresentationId);
        return of(product);
      }),
    );
  }

  private refreshProducts(selectedProductId: string): ReturnType<ProductCatalogApi['listProducts']> {
    return this.products.listProducts({ search: '', familyId: '', activeState: 'ACTIVE', page: 0, size: 100, sort: 'NAME' }).pipe(
      tap((products) => {
        this.productsPage.set(products.items);
        this.lineForm.controls.productId.setValue(selectedProductId);
      }),
    );
  }
}

function localDateAfterDays(days: number): string {
  const date = localToday();
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

function daysUntil(dateValue: string): number {
  const target = parseLocalDate(dateValue);
  const today = localToday();
  const millisecondsPerDay = 86_400_000;
  return Math.max(1, Math.round((target.getTime() - today.getTime()) / millisecondsPerDay));
}

function localToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function parseLocalDate(dateValue: string): Date {
  const [year, month, day] = dateValue.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function openExternalUrl(url: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener';
  anchor.click();
}

function triggerPdfDownload(download: QuotationPdfDownload): void {
  const url = URL.createObjectURL(download.blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = download.filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
