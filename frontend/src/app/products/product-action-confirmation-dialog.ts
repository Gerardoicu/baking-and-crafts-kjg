import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

export interface ProductActionConfirmationData {
  title: string;
  message: string;
  confirmLabel: string;
}

@Component({
  selector: 'app-product-action-confirmation-dialog',
  imports: [MatButtonModule, MatDialogModule],
  templateUrl: './product-action-confirmation-dialog.html',
})
export class ProductActionConfirmationDialog {
  protected readonly data = inject<ProductActionConfirmationData>(MAT_DIALOG_DATA);
}
