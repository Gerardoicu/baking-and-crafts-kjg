import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { QuotationApi } from './quotation-api';

describe('QuotationApi', () => {
  let api: QuotationApi;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(QuotationApi);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('creates draft quotations with presentation lines and no price override', () => {
    api.createQuotation({
      clientId: 'client-1',
      validityDays: 5,
      depositPercent: 50,
      notes: 'Entregar por la tarde',
      lines: [
        {
          id: null,
          presentationId: 'presentation-1',
          quantity: 2,
          customizationNote: 'Color rosa',
        },
      ],
    }).subscribe();

    const request = httpTesting.expectOne('/api/v1/quotations');

    expect(request.request.method).toBe('POST');
    expect(request.request.body.lines[0]).toEqual({
      id: null,
      presentationId: 'presentation-1',
      quantity: 2,
      customizationNote: 'Color rosa',
    });
    expect(request.request.body.lines[0].unitPrice).toBeUndefined();
    expect(request.request.body.lines[0].sortOrder).toBeUndefined();
    request.flush({});
  });

  it('filters quotation history by client id', () => {
    api.listQuotations('client-1', 0, 20).subscribe();

    const request = httpTesting.expectOne((candidate) => candidate.url === '/api/v1/quotations');

    expect(request.request.params.get('clientId')).toBe('client-1');
    request.flush({ items: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
  });

  it('downloads PDFs as authenticated blobs and reads the content-disposition filename', () => {
    api.downloadPdf('quotation-1', 'version-1', 'COT-2026-000001', 1).subscribe((download) => {
      expect(download.filename).toBe('COT-2026-000001-R1.pdf');
      expect(download.blob.type).toBe('application/pdf');
    });

    const request = httpTesting.expectOne('/api/v1/quotations/quotation-1/versions/version-1/pdf');
    expect(request.request.method).toBe('GET');
    request.flush(new Blob(['pdf'], { type: 'application/pdf' }), {
      headers: { 'Content-Disposition': 'attachment; filename="COT-2026-000001-R1.pdf"' },
    });
  });

  it('falls back to the deterministic PDF filename when the response header is absent', () => {
    api.downloadPdf('quotation-1', 'version-1', 'COT-2026-000002', 2).subscribe((download) => {
      expect(download.filename).toBe('COT-2026-000002-R2.pdf');
    });

    const request = httpTesting.expectOne('/api/v1/quotations/quotation-1/versions/version-1/pdf');
    request.flush(new Blob(['pdf'], { type: 'application/pdf' }));
  });

  it('keeps WhatsApp sharing on the version-owned endpoint', () => {
    api.share('quotation-1', 'version-1').subscribe();

    const request = httpTesting.expectOne('/api/v1/quotations/quotation-1/versions/version-1/share');
    expect(request.request.method).toBe('GET');
    request.flush({});
  });
});
