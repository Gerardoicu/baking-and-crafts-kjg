export type ProductActiveState = 'ACTIVE' | 'INACTIVE' | 'ALL';
export type ProductSort = 'NAME' | 'FAMILY' | 'NEWEST';

export interface ProductFamilyResponse {
  id: string;
  code: string;
  displayName: string;
}

export interface ProductSummaryResponse {
  id: string;
  name: string;
  familyId: string;
  familyDisplayName: string;
  active: boolean;
  updatedAt: string;
}

export interface ProductDetailResponse extends ProductSummaryResponse {
  description: string | null;
}

export interface ProductCatalogPageResponse {
  items: readonly ProductSummaryResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ProductSaveRequest {
  familyId: string;
  name: string;
  description: string | null;
}
