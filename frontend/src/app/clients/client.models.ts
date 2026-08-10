export type ClientActiveState = 'ACTIVE' | 'INACTIVE' | 'ALL';

export interface ClientAddressRequest {
  id: string | null;
  label: string | null;
  addressText: string;
}

export interface ClientAddressResponse {
  id: string;
  label: string | null;
  addressText: string;
  sortOrder: number;
  active: boolean;
}

export interface ClientSaveRequest {
  name: string;
  phone: string;
  birthday: string;
  addresses: readonly ClientAddressRequest[];
}

export interface ClientSummaryResponse {
  id: string;
  name: string;
  phone: string;
  birthday: string;
  active: boolean;
  updatedAt: string;
}

export interface ClientDetailResponse extends ClientSummaryResponse {
  addresses: readonly ClientAddressResponse[];
}

export interface ClientPageResponse {
  items: readonly ClientSummaryResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
