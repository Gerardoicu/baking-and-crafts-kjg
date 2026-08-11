import { CurrencyPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { filter, finalize, forkJoin, of, switchMap } from 'rxjs';

import { ProductCatalogApi } from './product-catalog-api';
import { ProductActionConfirmationDialog } from './product-action-confirmation-dialog';
import { ProductFamilyDialog } from './product-family-dialog';
import { ProductImagePreview } from './product-image-preview';
import { ProductPresentationDialog } from './product-presentation-dialog';
import { LoadingIndicator } from '../shell/loading-indicator';
import {
  ProductDetailResponse,
  ProductFamilyResponse,
  ProductFamilySaveRequest,
  ProductPresentationRequest,
  ProductPresentationResponse,
} from './product.models';

const MAX_PRODUCT_IMAGE_SIZE_BYTES = 5_242_880;

@Component({
  selector: 'app-product-editor-page',
  imports: [
    CurrencyPipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    LoadingIndicator,
    ProductImagePreview,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './product-editor-page.html',
  styleUrl: './product-editor-page.scss',
})
export class ProductEditorPage {
  private readonly api = inject(ProductCatalogApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productId = this.route.snapshot.paramMap.get('id');

  protected readonly families = signal<readonly ProductFamilyResponse[]>([]);
  protected readonly product = signal<ProductDetailResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly saveError = signal(false);
  protected readonly secondaryError = signal(false);
  protected readonly imageValidationError = signal('');
  protected readonly imagePreviewUrl = signal<string | null>(null);
  protected readonly pendingImageSelected = signal(false);
  protected readonly isEditing = this.productId !== null;
  protected readonly selectedPresentationId = new FormControl('', { nonNullable: true });
  protected readonly selectedFamilyId = signal('');
  protected readonly selectedPresentationValue = signal('');
  protected readonly form = this.formBuilder.group({
    familyId: ['', [Validators.required]],
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(1000)]],
  });
  protected readonly selectableFamilies = computed(() => this.families().filter(
    (family) => family.active || this.selectedFamilyId() === family.id,
  ));
  protected readonly selectedFamily = computed(() => this.families().find(
    (family) => family.id === this.selectedFamilyId(),
  ) ?? null);
  protected readonly selectedPresentation = computed(() => this.product()?.presentations.find(
    (presentation) => presentation.id === this.selectedPresentationValue(),
  ) ?? null);

  constructor() {
    this.destroyRef.onDestroy(() => this.revokeImagePreview());
    this.form.controls.familyId.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((familyId) => {
      this.selectedFamilyId.set(familyId);
    });
    this.selectedPresentationId.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((presentationId) => {
      this.selectedPresentationValue.set(presentationId);
    });

    forkJoin({
      families: this.api.listFamilies(),
      product: this.productId === null ? of(null) : this.api.findProduct(this.productId),
    }).pipe(
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(({ families, product }) => {
      this.families.set(families);
      if (product !== null) {
        this.product.set(product);
        this.form.setValue({
          familyId: product.familyId,
          name: product.name,
          description: product.description ?? '',
        });
        this.selectedPresentationId.setValue(product.presentations[0]?.id ?? '');
      }
    });
  }

  protected save(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const request = {
      familyId: this.form.controls.familyId.value,
      name: this.form.controls.name.value,
      description: this.form.controls.description.value.trim() || null,
    };

    this.saving.set(true);
    this.saveError.set(false);
    of(this.productId).pipe(
      switchMap((id) => id === null ? this.api.createProduct(request) : this.api.updateProduct(id, request)),
      switchMap((product) => this.savePendingImage(product)),
      finalize(() => this.saving.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => {
        void this.router.navigateByUrl('/productos');
      },
      error: () => {
        this.saveError.set(true);
      },
    });
  }

  protected createFamily(): void {
    this.dialog.open<ProductFamilyDialog, { family: null }, ProductFamilySaveRequest>(ProductFamilyDialog, {
      data: { family: null },
    }).afterClosed().pipe(
      filter((request): request is ProductFamilySaveRequest => request !== undefined),
      switchMap((request) => this.api.createFamily(request)),
      switchMap((family) => {
        this.form.controls.familyId.setValue(family.id);
        return this.api.listFamilies();
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (families) => this.families.set(families),
      error: () => this.secondaryError.set(true),
    });
  }

  protected editFamily(): void {
    const family = this.selectedFamily();
    if (family === null) {
      return;
    }
    this.dialog.open<ProductFamilyDialog, { family: ProductFamilyResponse }, ProductFamilySaveRequest>(ProductFamilyDialog, {
      data: { family },
    }).afterClosed().pipe(
      filter((request): request is ProductFamilySaveRequest => request !== undefined),
      switchMap((request) => this.api.updateFamily(family.id, request)),
      switchMap((updated) => {
        this.form.controls.familyId.setValue(updated.id);
        return this.api.listFamilies();
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (families) => this.families.set(families),
      error: () => this.secondaryError.set(true),
    });
  }

  protected toggleSelectedFamily(): void {
    const family = this.selectedFamily();
    if (family === null) {
      return;
    }
    const request$ = family.active
      ? this.confirmDeactivation('Desactivar familia', `¿Desactivar la familia ${family.displayName}?`).pipe(
        switchMap(() => this.api.deactivateFamily(family.id)),
      )
      : this.api.reactivateFamily(family.id);
    this.secondaryError.set(false);
    request$.pipe(
      switchMap(() => this.api.listFamilies()),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (families) => this.families.set(families),
      error: () => this.secondaryError.set(true),
    });
  }

  protected createPresentation(): void {
    const product = this.product();
    if (product === null) {
      return;
    }
    this.dialog.open<ProductPresentationDialog, { presentation: null }, ProductPresentationRequest>(ProductPresentationDialog, {
      data: { presentation: null },
    }).afterClosed().pipe(
      filter((request): request is ProductPresentationRequest => request !== undefined),
      switchMap((request) => this.api.createPresentation(product.id, request)),
      switchMap((created) => {
        this.selectedPresentationId.setValue(created.id);
        return this.api.findProduct(product.id);
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => this.product.set(updated),
      error: () => this.secondaryError.set(true),
    });
  }

  protected editPresentation(): void {
    const product = this.product();
    const presentation = this.selectedPresentation();
    if (product === null || presentation === null) {
      return;
    }
    this.dialog.open<ProductPresentationDialog, { presentation: ProductPresentationResponse }, ProductPresentationRequest>(ProductPresentationDialog, {
      data: { presentation },
    }).afterClosed().pipe(
      filter((request): request is ProductPresentationRequest => request !== undefined),
      switchMap((request) => this.api.updatePresentation(product.id, presentation.id, request)),
      switchMap((updatedPresentation) => {
        this.selectedPresentationId.setValue(updatedPresentation.id);
        return this.api.findProduct(product.id);
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => this.product.set(updated),
      error: () => this.secondaryError.set(true),
    });
  }

  protected toggleSelectedPresentation(): void {
    const product = this.product();
    const presentation = this.selectedPresentation();
    if (product === null || presentation === null) {
      return;
    }
    const request$ = presentation.active
      ? this.confirmDeactivation('Desactivar presentación', `¿Desactivar la presentación ${presentation.label}?`).pipe(
        switchMap(() => this.api.deactivatePresentation(product.id, presentation.id)),
      )
      : this.api.reactivatePresentation(product.id, presentation.id);
    request$.pipe(
      switchMap(() => this.api.findProduct(product.id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => this.product.set(updated),
      error: () => this.secondaryError.set(true),
    });
  }

  protected uploadImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file === undefined) {
      return;
    }
    if (file.size > MAX_PRODUCT_IMAGE_SIZE_BYTES) {
      this.pendingImageFile = null;
      this.pendingImageSelected.set(false);
      this.replaceImagePreview(null);
      this.imageValidationError.set('La imagen debe pesar máximo 5 MB.');
      input.value = '';
      return;
    }
    this.imageValidationError.set('');
    this.pendingImageFile = file;
    this.pendingImageSelected.set(true);
    this.replaceImagePreview(URL.createObjectURL(file));
    input.value = '';
  }

  protected deleteImage(): void {
    const product = this.product();
    if (this.pendingImageFile !== null) {
      this.pendingImageFile = null;
      this.pendingImageSelected.set(false);
      this.imageValidationError.set('');
      this.replaceImagePreview(null);
      return;
    }
    if (product === null) {
      return;
    }
    this.api.deleteImage(product.id).pipe(
      switchMap(() => this.api.findProduct(product.id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => {
        this.product.set(updated);
        this.replaceImagePreview(null);
      },
      error: () => this.secondaryError.set(true),
    });
  }

  private replaceImagePreview(url: string | null): void {
    this.revokeImagePreview();
    this.imagePreviewUrl.set(url);
  }

  private pendingImageFile: File | null = null;

  private savePendingImage(product: ProductDetailResponse) {
    if (this.pendingImageFile === null) {
      return of(product);
    }
    return this.api.uploadImage(product.id, this.pendingImageFile).pipe(
      switchMap(() => this.api.findProduct(product.id)),
      switchMap((updated) => {
        this.pendingImageFile = null;
        this.pendingImageSelected.set(false);
        this.imageValidationError.set('');
        this.replaceImagePreview(null);
        return of(updated);
      }),
    );
  }

  private revokeImagePreview(): void {
    const current = this.imagePreviewUrl();
    if (current !== null) {
      URL.revokeObjectURL(current);
    }
  }

  private confirmDeactivation(title: string, message: string) {
    return this.dialog.open<ProductActionConfirmationDialog, { title: string; message: string; confirmLabel: string }, boolean>(
      ProductActionConfirmationDialog,
      {
        data: {
          title,
          message,
          confirmLabel: 'Desactivar',
        },
      },
    ).afterClosed().pipe(filter((confirmed): confirmed is true => confirmed === true));
  }
}
