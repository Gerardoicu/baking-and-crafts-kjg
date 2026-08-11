export type QuotationStatus = 'DRAFT' | 'ISSUED';

export interface QuotationDraftLineRequest {
  id: string | null;
  presentationId: string;
  quantity: number;
  customizationNote: string | null;
}

export interface QuotationCreateRequest {
  clientId: string;
  validityDays: number;
  depositPercent: number;
  notes: string | null;
  lines: readonly QuotationDraftLineRequest[];
}

export type QuotationDraftUpdateRequest = QuotationCreateRequest;

export interface QuotationSummaryResponse {
  id: string;
  quotationNumber: string | null;
  status: QuotationStatus;
  currentRevision: number;
  clientId: string;
  clientName: string;
  clientPhone: string;
  updatedAt: string;
  latestIssuedVersionId: string | null;
  latestIssuedRevision: number | null;
  latestIssuedAt: string | null;
  total: number | null;
}

export interface QuotationPageResponse {
  items: readonly QuotationSummaryResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface QuotationDraftLineResponse extends QuotationDraftLineRequest {
  id: string;
  productName: string;
  presentationLabel: string;
  quotedUnitPrice: number;
  sortOrder: number;
}

export interface QuotationVersionLineResponse {
  presentationId: string | null;
  productName: string;
  presentationLabel: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  customizationNote: string | null;
}

export interface QuotationVersionResponse {
  id: string;
  quotationNumber: string;
  revision: number;
  issuedAt: string;
  expiresOn: string;
  clientName: string;
  clientPhone: string;
  depositPercent: number;
  subtotal: number;
  total: number;
  depositAmount: number;
  notes: string | null;
  lines: readonly QuotationVersionLineResponse[];
}

export interface QuotationDetailResponse {
  id: string;
  quotationNumber: string | null;
  status: QuotationStatus;
  currentRevision: number;
  clientId: string;
  validityDays: number;
  depositPercent: number;
  notes: string | null;
  draftLines: readonly QuotationDraftLineResponse[];
  versions: readonly QuotationVersionResponse[];
}

export interface QuotationShareResponse {
  message: string;
  whatsappUrl: string;
  fallbackInstruction: string;
}
