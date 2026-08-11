import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { ProductDetailResponse, ProductFamilyResponse } from './product.models';

export interface ProductQuickDialogData {
  product: ProductDetailResponse | null;
  families: readonly ProductFamilyResponse[];
}

@Component({
  selector: 'app-product-quick-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule],
  templateUrl: './product-quick-dialog.html',
  styleUrl: './product-quick-dialog.scss',
})
export class ProductQuickDialog {
  private readonly dialogRef = inject(MatDialogRef<ProductQuickDialog>);
  private readonly data = inject<ProductQuickDialogData>(MAT_DIALOG_DATA);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly isEditing = this.data.product !== null;
  protected readonly families = this.data.families.filter((family) => family.active || family.id === this.data.product?.familyId);
  protected readonly form = this.formBuilder.group({
    familyId: [this.data.product?.familyId ?? '', [Validators.required]],
    name: [this.data.product?.name ?? '', [Validators.required, Validators.maxLength(120)]],
    description: [this.data.product?.description ?? '', [Validators.maxLength(1000)]],
  });

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.dialogRef.close({
      familyId: value.familyId,
      name: value.name.trim(),
      description: value.description.trim() || null,
    });
  }
}
