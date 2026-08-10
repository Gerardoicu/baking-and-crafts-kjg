import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, finalize, forkJoin, of } from 'rxjs';

import { ProductCatalogApi } from './product-catalog-api';
import {
  ProductActiveState,
  ProductCatalogPageResponse,
  ProductFamilyResponse,
  ProductSort,
} from './product.models';

const INITIAL_PAGE: ProductCatalogPageResponse = {
  items: [],
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
};

@Component({
  selector: 'app-product-catalog-page',
  imports: [
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './product-catalog-page.html',
  styleUrl: './product-catalog-page.scss',
})
export class ProductCatalogPage {
  private readonly api = inject(ProductCatalogApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly familyControl = new FormControl('', { nonNullable: true });
  protected readonly activeStateControl = new FormControl<ProductActiveState>('ACTIVE', { nonNullable: true });
  protected readonly sortControl = new FormControl<ProductSort>('NAME', { nonNullable: true });
  protected readonly families = signal<readonly ProductFamilyResponse[]>([]);
  protected readonly page = signal<ProductCatalogPageResponse>(INITIAL_PAGE);
  protected readonly thumbnailUrls = signal<Record<string, string>>({});
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => this.revokeThumbnails());

    forkJoin({
      families: this.api.listFamilies(),
      products: this.api.listProducts(this.query()),
    }).pipe(
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: ({ families, products }) => {
        this.families.set(families);
        this.page.set(products);
        this.loadThumbnails(products.items);
      },
      error: () => {
        this.loadError.set(true);
      },
    });

    this.searchControl.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => this.reload());

    this.familyControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.reload());
    this.activeStateControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.reload());
    this.sortControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.reload());
  }

  protected previousPage(): void {
    if (this.page().page > 0) {
      this.reload(this.page().page - 1);
    }
  }

  protected nextPage(): void {
    if (this.page().page + 1 < this.page().totalPages) {
      this.reload(this.page().page + 1);
    }
  }

  protected deactivate(id: string): void {
    this.api.deactivateProduct(id).subscribe(() => this.reload(this.page().page));
  }

  protected reactivate(id: string): void {
    this.api.reactivateProduct(id).subscribe(() => this.reload(this.page().page));
  }

  private reload(page = 0): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.api.listProducts(this.query(page)).pipe(
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (products) => {
        this.page.set(products);
        this.loadThumbnails(products.items);
      },
      error: () => this.loadError.set(true),
    });
  }

  protected thumbnailUrl(productId: string): string | null {
    return this.thumbnailUrls()[productId] ?? null;
  }

  private loadThumbnails(products: ProductCatalogPageResponse['items']): void {
    this.revokeThumbnails();
    const productsWithImages = products.filter((product) => product.hasImage);
    if (productsWithImages.length === 0) {
      this.thumbnailUrls.set({});
      return;
    }
    forkJoin(productsWithImages.map((product) => this.api.productImage(product.id).pipe(
      catchError(() => of(null)),
    ))).pipe(takeUntilDestroyed(this.destroyRef)).subscribe((images) => {
      const urls: Record<string, string> = {};
      images.forEach((image, index) => {
        if (image !== null) {
          urls[productsWithImages[index].id] = URL.createObjectURL(image);
        }
      });
      this.thumbnailUrls.set(urls);
    });
  }

  private revokeThumbnails(): void {
    Object.values(this.thumbnailUrls()).forEach((url) => URL.revokeObjectURL(url));
    this.thumbnailUrls.set({});
  }

  private query(page = 0) {
    return {
      search: this.searchControl.value,
      familyId: this.familyControl.value,
      activeState: this.activeStateControl.value,
      page,
      size: 20,
      sort: this.sortControl.value,
    };
  }
}
