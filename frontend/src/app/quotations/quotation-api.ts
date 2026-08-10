import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  QuotationCreateRequest,
  QuotationDetailResponse,
  QuotationDraftUpdateRequest,
  QuotationPageResponse,
  QuotationShareResponse,
  QuotationVersionResponse,
} from './quotation.models';

export interface QuotationPdfDownload {
  blob: Blob;
  filename: string;
}

@Injectable({ providedIn: 'root' })
export class QuotationApi {
  private readonly http = inject(HttpClient);

  listQuotations(clientId = '', page = 0, size = 20): Observable<QuotationPageResponse> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (clientId !== '') {
      params = params.set('clientId', clientId);
    }
    return this.http.get<QuotationPageResponse>('/api/v1/quotations', { params });
  }

  createQuotation(request: QuotationCreateRequest): Observable<QuotationDetailResponse> {
    return this.http.post<QuotationDetailResponse>('/api/v1/quotations', request);
  }

  findQuotation(id: string): Observable<QuotationDetailResponse> {
    return this.http.get<QuotationDetailResponse>(`/api/v1/quotations/${id}`);
  }

  updateDraft(id: string, request: QuotationDraftUpdateRequest): Observable<QuotationDetailResponse> {
    return this.http.put<QuotationDetailResponse>(`/api/v1/quotations/${id}/draft`, request);
  }

  issue(id: string): Observable<QuotationVersionResponse> {
    return this.http.post<QuotationVersionResponse>(`/api/v1/quotations/${id}/issue`, {});
  }

  createRevision(id: string): Observable<QuotationDetailResponse> {
    return this.http.post<QuotationDetailResponse>(`/api/v1/quotations/${id}/revisions`, {});
  }

  reactivate(id: string): Observable<QuotationDetailResponse> {
    return this.http.post<QuotationDetailResponse>(`/api/v1/quotations/${id}/reactivate`, {});
  }

  share(id: string, versionId: string): Observable<QuotationShareResponse> {
    return this.http.get<QuotationShareResponse>(`/api/v1/quotations/${id}/versions/${versionId}/share`);
  }

  downloadPdf(id: string, versionId: string, quotationNumber: string, revision: number): Observable<QuotationPdfDownload> {
    return this.http.get(`/api/v1/quotations/${id}/versions/${versionId}/pdf`, {
      observe: 'response',
      responseType: 'blob',
    }).pipe(
      map((response) => ({
        blob: response.body ?? new Blob([], { type: 'application/pdf' }),
        filename: filenameFrom(response, this.pdfFilename(quotationNumber, revision)),
      }))
    );
  }

  pdfFilename(quotationNumber: string, revision: number): string {
    return `${quotationNumber}-R${revision}.pdf`;
  }
}

function filenameFrom(response: HttpResponse<Blob>, fallback: string): string {
  const disposition = response.headers.get('Content-Disposition') ?? response.headers.get('content-disposition');
  const match = disposition?.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
  return match?.[1] === undefined ? fallback : decodeURIComponent(match[1].replace(/"$/, ''));
}
