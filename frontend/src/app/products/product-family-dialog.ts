import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { ProductFamilyResponse } from './product.models';

export interface ProductFamilyDialogData {
  family: ProductFamilyResponse | null;
}

@Component({
  selector: 'app-product-family-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  templateUrl: './product-family-dialog.html',
  styleUrl: './product-family-dialog.scss',
})
export class ProductFamilyDialog {
  private readonly dialogRef = inject(MatDialogRef<ProductFamilyDialog>);
  private readonly data = inject<ProductFamilyDialogData>(MAT_DIALOG_DATA);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly isEditing = this.data.family !== null;
  protected readonly form = this.formBuilder.group({
    displayName: [this.data.family?.displayName ?? '', [Validators.required, Validators.maxLength(80)]],
    sortOrder: [this.data.family?.sortOrder ?? 0, [Validators.min(0)]],
  });

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.dialogRef.close(this.form.getRawValue());
  }
}
