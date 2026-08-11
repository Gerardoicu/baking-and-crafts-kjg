import { Component, DestroyRef, Input, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Subscription } from 'rxjs';

import { ProductCatalogApi } from './product-catalog-api';
import { ProductImageLightbox } from './product-image-lightbox';

@Component({
  selector: 'app-product-image-preview',
  imports: [MatIconModule],
  templateUrl: './product-image-preview.html',
  styleUrl: './product-image-preview.scss',
})
export class ProductImagePreview implements OnChanges {
  @Input({ required: true }) productName = '';
  @Input() productId: string | null = null;
  @Input() hasImage = false;
  @Input() imageUrl: string | null = null;
  @Input() variant: 'thumbnail' | 'preview' = 'thumbnail';

  private readonly api = inject(ProductCatalogApi);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private imageSubscription: Subscription | null = null;
  private ownedObjectUrl: string | null = null;

  protected readonly displayedUrl = signal<string | null>(null);
  protected readonly loadFailed = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => this.cleanup());
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['productId'] || changes['hasImage'] || changes['imageUrl']) {
      this.loadImage();
    }
  }

  protected open(): void {
    const imageUrl = this.displayedUrl();
    if (imageUrl === null) {
      return;
    }
    this.dialog.open(ProductImageLightbox, {
      data: {
        imageUrl,
        alt: this.altText(),
      },
      autoFocus: 'dialog',
      restoreFocus: true,
      maxWidth: '96vw',
      panelClass: 'product-image-lightbox-panel',
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.open();
    }
  }

  protected altText(): string {
    return `Imagen de ${this.productName}`;
  }

  private loadImage(): void {
    this.cleanup();
    this.loadFailed.set(false);
    if (this.imageUrl !== null) {
      this.displayedUrl.set(this.imageUrl);
      return;
    }
    if (!this.hasImage || this.productId === null) {
      this.displayedUrl.set(null);
      return;
    }
    this.imageSubscription = this.api.productImage(this.productId).subscribe({
      next: (image) => {
        this.ownedObjectUrl = URL.createObjectURL(image);
        this.displayedUrl.set(this.ownedObjectUrl);
      },
      error: () => {
        this.displayedUrl.set(null);
        this.loadFailed.set(true);
      },
    });
  }

  private cleanup(): void {
    this.imageSubscription?.unsubscribe();
    this.imageSubscription = null;
    if (this.ownedObjectUrl !== null) {
      URL.revokeObjectURL(this.ownedObjectUrl);
      this.ownedObjectUrl = null;
    }
  }
}
