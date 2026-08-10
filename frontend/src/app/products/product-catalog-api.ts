import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  ProductActiveState,
  ProductCatalogPageResponse,
  ProductDetailResponse,
  ProductFamilyResponse,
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
}
