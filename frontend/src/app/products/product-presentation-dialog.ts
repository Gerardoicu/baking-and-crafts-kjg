import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { ProductPresentationResponse } from './product.models';

export interface ProductPresentationDialogData {
  presentation: ProductPresentationResponse | null;
}

@Component({
  selector: 'app-product-presentation-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  templateUrl: './product-presentation-dialog.html',
  styleUrl: './product-presentation-dialog.scss',
})
export class ProductPresentationDialog {
  private readonly dialogRef = inject(MatDialogRef<ProductPresentationDialog>);
  private readonly data = inject<ProductPresentationDialogData>(MAT_DIALOG_DATA);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly isEditing = this.data.presentation !== null;
  protected readonly form = this.formBuilder.group({
    label: [this.data.presentation?.label ?? '', [Validators.required, Validators.maxLength(80)]],
    currentPrice: [this.data.presentation?.currentPrice ?? 0, [Validators.required, Validators.min(0.01)]],
  });

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.dialogRef.close(this.form.getRawValue());
  }
}
