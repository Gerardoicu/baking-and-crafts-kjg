import { Component, DestroyRef, inject, signal } from '@angular/core';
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
import { ProductFamilyResponse } from './product.models';

@Component({
  selector: 'app-product-editor-page',
  imports: [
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
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly saveError = signal(false);
  protected readonly isEditing = this.productId !== null;
  protected readonly form = this.formBuilder.group({
    familyId: ['', [Validators.required]],
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(1000)]],
  });

  constructor() {
    forkJoin({
      families: this.api.listFamilies(),
      product: this.productId === null ? of(null) : this.api.findProduct(this.productId),
    }).pipe(
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(({ families, product }) => {
      this.families.set(families);
      if (product !== null) {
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
}
