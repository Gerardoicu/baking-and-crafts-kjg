import { CurrencyPipe } from '@angular/common';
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

import { ProductCatalogApi } from './product-catalog-api';
import { ProductDetailResponse, ProductFamilyResponse } from './product.models';

@Component({
  selector: 'app-product-editor-page',
  imports: [
    CurrencyPipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './product-editor-page.html',
  styleUrl: './product-editor-page.scss',
})
export class ProductEditorPage {
  private readonly api = inject(ProductCatalogApi);
  private readonly destroyRef = inject(DestroyRef);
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
  protected readonly imagePreviewUrl = signal<string | null>(null);
  protected readonly isEditing = this.productId !== null;
  protected readonly selectableFamilies = computed(() => this.families().filter(
    (family) => family.active || this.form.controls.familyId.value === family.id,
  ));
  protected readonly form = this.formBuilder.group({
    familyId: ['', [Validators.required]],
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(1000)]],
  });
  protected readonly familyForm = this.formBuilder.group({
    displayName: ['', [Validators.required, Validators.maxLength(80)]],
    sortOrder: [0, [Validators.min(0)]],
  });
  protected readonly presentationForm = this.formBuilder.group({
    label: ['', [Validators.required, Validators.maxLength(80)]],
    currentPrice: [0, [Validators.required, Validators.min(0.01)]],
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.revokeImagePreview());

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
        this.loadProductImagePreview(product);
        this.form.setValue({
          familyId: product.familyId,
          name: product.name,
          description: product.description ?? '',
        });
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
    if (this.familyForm.invalid) {
      this.familyForm.markAllAsTouched();
      return;
    }
    this.secondaryError.set(false);
    this.api.createFamily(this.familyForm.getRawValue()).pipe(
      switchMap((family) => {
        this.form.controls.familyId.setValue(family.id);
        this.familyForm.reset({ displayName: '', sortOrder: 0 });
        return this.api.listFamilies();
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (families) => this.families.set(families),
      error: () => this.secondaryError.set(true),
    });
  }

  protected toggleFamily(family: ProductFamilyResponse): void {
    if (family.active && !globalThis.confirm(`Desactivar la familia ${family.displayName}?`)) {
      return;
    }
    this.secondaryError.set(false);
    const request = family.active ? this.api.deactivateFamily(family.id) : this.api.reactivateFamily(family.id);
    request.pipe(
      switchMap(() => this.api.listFamilies()),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (families) => this.families.set(families),
      error: () => this.secondaryError.set(true),
    });
  }

  protected createPresentation(): void {
    const product = this.product();
    if (product === null || this.presentationForm.invalid) {
      this.presentationForm.markAllAsTouched();
      return;
    }
    this.secondaryError.set(false);
    this.api.createPresentation(product.id, this.presentationForm.getRawValue()).pipe(
      switchMap(() => this.api.findProduct(product.id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => {
        this.product.set(updated);
        this.presentationForm.reset({ label: '', currentPrice: 0 });
      },
      error: () => this.secondaryError.set(true),
    });
  }

  protected togglePresentation(presentationId: string, active: boolean): void {
    const product = this.product();
    if (product === null) {
      return;
    }
    if (active && !globalThis.confirm('Desactivar esta presentación?')) {
      return;
    }
    const request = active
      ? this.api.deactivatePresentation(product.id, presentationId)
      : this.api.reactivatePresentation(product.id, presentationId);
    request.pipe(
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
    const product = this.product();
    if (file === undefined || product === null) {
      return;
    }
    this.replaceImagePreview(URL.createObjectURL(file));
    this.api.uploadImage(product.id, file).pipe(
      switchMap(() => this.api.findProduct(product.id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => {
        this.product.set(updated);
        this.loadProductImagePreview(updated);
        input.value = '';
      },
      error: () => this.secondaryError.set(true),
    });
  }

  protected deleteImage(): void {
    const product = this.product();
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

  private loadProductImagePreview(product: ProductDetailResponse): void {
    if (product.image === null) {
      this.replaceImagePreview(null);
      return;
    }
    this.api.productImage(product.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (image) => this.replaceImagePreview(URL.createObjectURL(image)),
      error: () => this.replaceImagePreview(null),
    });
  }

  private replaceImagePreview(url: string | null): void {
    this.revokeImagePreview();
    this.imagePreviewUrl.set(url);
  }

  private revokeImagePreview(): void {
    const current = this.imagePreviewUrl();
    if (current !== null) {
      URL.revokeObjectURL(current);
    }
  }
}
