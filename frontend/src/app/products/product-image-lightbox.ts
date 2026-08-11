import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface ProductImageLightboxData {
  imageUrl: string;
  alt: string;
}

@Component({
  selector: 'app-product-image-lightbox',
  imports: [MatButtonModule, MatDialogModule, MatIconModule],
  templateUrl: './product-image-lightbox.html',
  styleUrl: './product-image-lightbox.scss',
})
export class ProductImageLightbox {
  private readonly dialogRef = inject(MatDialogRef<ProductImageLightbox>);
  protected readonly data = inject<ProductImageLightboxData>(MAT_DIALOG_DATA);

  protected close(): void {
    this.dialogRef.close();
  }
}
