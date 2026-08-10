import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  ProductActiveState,
  ProductCatalogPageResponse,
  ProductDetailResponse,
  ProductFamilySaveRequest,
  ProductFamilyResponse,
  ProductImageMetadataResponse,
  ProductPresentationRequest,
  ProductPresentationResponse,
  ProductSaveRequest,
  ProductSort,
} from './product.models';

export interface ProductCatalogQuery {
  search: string;
  familyId: string;
  activeState: ProductActiveState;
  page: number;
  size: number;
  sort: ProductSort;
}

@Injectable({ providedIn: 'root' })
export class ProductCatalogApi {
  private readonly http = inject(HttpClient);

  listFamilies(): Observable<readonly ProductFamilyResponse[]> {
    return this.http.get<readonly ProductFamilyResponse[]>('/api/v1/product-families');
  }

  createFamily(request: ProductFamilySaveRequest): Observable<ProductFamilyResponse> {
    return this.http.post<ProductFamilyResponse>('/api/v1/product-families', request);
  }

  updateFamily(id: string, request: ProductFamilySaveRequest): Observable<ProductFamilyResponse> {
    return this.http.put<ProductFamilyResponse>(`/api/v1/product-families/${id}`, request);
  }

  deactivateFamily(id: string): Observable<ProductFamilyResponse> {
    return this.http.post<ProductFamilyResponse>(`/api/v1/product-families/${id}/deactivate`, {});
  }

  reactivateFamily(id: string): Observable<ProductFamilyResponse> {
    return this.http.post<ProductFamilyResponse>(`/api/v1/product-families/${id}/reactivate`, {});
  }

  listProducts(query: ProductCatalogQuery): Observable<ProductCatalogPageResponse> {
    let params = new HttpParams()
      .set('activeState', query.activeState)
      .set('page', query.page)
      .set('size', query.size)
      .set('sort', query.sort);

    if (query.search.trim() !== '') {
      params = params.set('search', query.search.trim());
    }
    if (query.familyId !== '') {
      params = params.set('familyId', query.familyId);
    }

    return this.http.get<ProductCatalogPageResponse>('/api/v1/products', { params });
  }

  findProduct(id: string): Observable<ProductDetailResponse> {
    return this.http.get<ProductDetailResponse>(`/api/v1/products/${id}`);
  }

  createProduct(request: ProductSaveRequest): Observable<ProductDetailResponse> {
    return this.http.post<ProductDetailResponse>('/api/v1/products', request);
  }

  updateProduct(id: string, request: ProductSaveRequest): Observable<ProductDetailResponse> {
    return this.http.put<ProductDetailResponse>(`/api/v1/products/${id}`, request);
  }

  deactivateProduct(id: string): Observable<ProductDetailResponse> {
    return this.http.post<ProductDetailResponse>(`/api/v1/products/${id}/deactivate`, {});
  }

  reactivateProduct(id: string): Observable<ProductDetailResponse> {
    return this.http.post<ProductDetailResponse>(`/api/v1/products/${id}/reactivate`, {});
  }

  createPresentation(productId: string, request: ProductPresentationRequest): Observable<ProductPresentationResponse> {
    return this.http.post<ProductPresentationResponse>(`/api/v1/products/${productId}/presentations`, request);
  }

  updatePresentation(
    productId: string,
    presentationId: string,
    request: ProductPresentationRequest,
  ): Observable<ProductPresentationResponse> {
    return this.http.put<ProductPresentationResponse>(
      `/api/v1/products/${productId}/presentations/${presentationId}`,
      request,
    );
  }

  deactivatePresentation(productId: string, presentationId: string): Observable<ProductPresentationResponse> {
    return this.http.post<ProductPresentationResponse>(
      `/api/v1/products/${productId}/presentations/${presentationId}/deactivate`,
      {},
    );
  }

  reactivatePresentation(productId: string, presentationId: string): Observable<ProductPresentationResponse> {
    return this.http.post<ProductPresentationResponse>(
      `/api/v1/products/${productId}/presentations/${presentationId}/reactivate`,
      {},
    );
  }

  uploadImage(productId: string, file: File): Observable<ProductImageMetadataResponse> {
    const formData = new FormData();
    formData.set('file', file);
    return this.http.put<ProductImageMetadataResponse>(`/api/v1/products/${productId}/image`, formData);
  }

  productImage(productId: string): Observable<Blob> {
    return this.http.get(`/api/v1/products/${productId}/image`, { responseType: 'blob' });
  }

  deleteImage(productId: string): Observable<void> {
    return this.http.delete<void>(`/api/v1/products/${productId}/image`);
  }
}
