export type QuotationStatus = 'DRAFT' | 'ISSUED';

export interface QuotationDraftLineRequest {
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
  updatedAt: string;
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
  currentPrice: number;
  sortOrder: number;
}

export interface QuotationVersionLineResponse {
  id: string;
  productName: string;
  presentationLabel: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  customizationNote: string | null;
  sortOrder: number;
}

export interface QuotationVersionResponse {
  id: string;
  quotationNumber: string;
  revision: number;
  issuedAt: string;
  expiresOn: string;
  clientName: string;
  clientPhone: string;
  subtotal: number;
  total: number;
  requiredDeposit: number;
  notes: string | null;
  lines: readonly QuotationVersionLineResponse[];
}

export interface QuotationDetailResponse extends QuotationSummaryResponse {
  draftValidityDays: number;
  draftDepositPercent: number;
  draftNotes: string | null;
  draftLines: readonly QuotationDraftLineResponse[];
  versions: readonly QuotationVersionResponse[];
}

export interface QuotationShareResponse {
  message: string;
  whatsappUrl: string;
  fallbackInstruction: string;
}
