export type ProductActiveState = 'ACTIVE' | 'INACTIVE' | 'ALL';
export type ProductSort = 'NAME' | 'FAMILY' | 'NEWEST';

export interface ProductFamilyResponse {
  id: string;
  code: string;
  displayName: string;
  sortOrder: number;
  active: boolean;
}

export interface ProductSummaryResponse {
  id: string;
  name: string;
  familyId: string;
  familyDisplayName: string;
  active: boolean;
  hasImage: boolean;
  updatedAt: string;
}

export interface ProductDetailResponse {
  id: string;
  name: string;
  familyId: string;
  familyDisplayName: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  description: string | null;
  image: ProductImageMetadataResponse | null;
  presentations: readonly ProductPresentationResponse[];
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

export interface ProductFamilySaveRequest {
  displayName: string;
  sortOrder: number;
}

export interface ProductPresentationRequest {
  label: string;
  currentPrice: number;
}

export interface ProductPresentationResponse {
  id: string;
  label: string;
  currentPrice: number;
  active: boolean;
}

export interface ProductImageMetadataResponse {
  id: string;
  contentType: string;
  originalFilename: string;
  sizeBytes: number;
}
