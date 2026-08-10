import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { QuotationDraftLineResponse } from './quotation.models';
import { QuotationEditorPage } from './quotation-editor-page';

describe('QuotationEditorPage', () => {
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuotationEditorPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  it('redirects a created draft and updates it on the next save', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    httpTesting.expectOne((request) => request.url === '/api/v1/clients').flush({ items: [{ id: 'client-1', name: 'Cliente', phone: '55 1234 5678', birthday: '1990-05-10', active: true, updatedAt: '2026-08-10T00:00:00Z' }], page: 0, size: 100, totalElements: 1, totalPages: 1 });
    httpTesting.expectOne((request) => request.url === '/api/v1/products').flush({ items: [], page: 0, size: 100, totalElements: 0, totalPages: 0 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nueva cotización');
    expect(fixture.nativeElement.textContent).toContain('Agregar línea');

    fixture.componentInstance['form'].setValue({
      clientId: 'client-1',
      validityDays: 5,
      depositPercent: 50,
      notes: '',
    });
    fixture.componentInstance['lines'].set([
      {
        presentationId: 'presentation-1',
        productName: 'Pastel',
        presentationLabel: '18 cm',
        currentPrice: 300,
        quantity: 1,
        customizationNote: null,
      },
    ]);

    fixture.componentInstance['saveDraft']();

    const create = httpTesting.expectOne('/api/v1/quotations');
    expect(create.request.method).toBe('POST');
    create.flush(quotation('quotation-1', [
      {
        id: 'line-1',
        presentationId: 'presentation-1',
        productName: 'Pastel',
        presentationLabel: '18 cm',
        currentPrice: 300,
        quantity: 1,
        customizationNote: null,
        sortOrder: 1,
      },
    ]));

    expect(navigate).toHaveBeenCalledWith('/cotizaciones/quotation-1/editar', { replaceUrl: true });

    fixture.componentInstance['saveDraft']();

    const update = httpTesting.expectOne('/api/v1/quotations/quotation-1/draft');
    expect(update.request.method).toBe('PUT');
    update.flush(quotation('quotation-1'));
  });

  it('shows revision creation instead of draft editing for issued quotations', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    httpTesting.expectOne((request) => request.url === '/api/v1/clients').flush({ items: [], page: 0, size: 100, totalElements: 0, totalPages: 0 });
    httpTesting.expectOne((request) => request.url === '/api/v1/products').flush({ items: [], page: 0, size: 100, totalElements: 0, totalPages: 0 });

    fixture.componentInstance['applyQuotation']({
      ...quotation('quotation-1'),
      quotationNumber: 'COT-2026-000001',
      status: 'ISSUED',
      versions: [version()],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Cotización emitida');
    expect(fixture.nativeElement.textContent).toContain('Crear nueva revisión');
    expect(fixture.nativeElement.textContent).not.toContain('Guardar borrador');

    fixture.componentInstance['newRevision']();
    const request = httpTesting.expectOne('/api/v1/quotations/quotation-1/revisions');
    expect(request.request.method).toBe('POST');
    request.flush(quotation('quotation-1'));
  });

  it('downloads a PDF through the authenticated API service and reports failures', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    const url = 'blob:quotation';
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue(url);
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.fn();
    vi.spyOn(document, 'createElement').mockReturnValue({
      href: '',
      download: '',
      click,
    } as unknown as HTMLAnchorElement);

    httpTesting.expectOne((request) => request.url === '/api/v1/clients').flush({ items: [], page: 0, size: 100, totalElements: 0, totalPages: 0 });
    httpTesting.expectOne((request) => request.url === '/api/v1/products').flush({ items: [], page: 0, size: 100, totalElements: 0, totalPages: 0 });
    fixture.componentInstance['applyQuotation']({
      ...quotation('quotation-1'),
      quotationNumber: 'COT-2026-000001',
      status: 'ISSUED',
      versions: [version()],
    });

    fixture.componentInstance['downloadPdf']('version-1', 'COT-2026-000001', 1);
    const download = httpTesting.expectOne('/api/v1/quotations/quotation-1/versions/version-1/pdf');
    expect(download.request.method).toBe('GET');
    download.flush(new Blob(['pdf'], { type: 'application/pdf' }), {
      headers: { 'Content-Disposition': 'attachment; filename="COT-2026-000001-R1.pdf"' },
    });

    expect(createUrl).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revokeUrl).toHaveBeenCalledWith(url);

    fixture.componentInstance['downloadPdf']('version-1', 'COT-2026-000001', 1);
    httpTesting.expectOne('/api/v1/quotations/quotation-1/versions/version-1/pdf')
      .flush(new Blob([], { type: 'application/pdf' }), { status: 401, statusText: 'Unauthorized' });

    expect(fixture.componentInstance['downloadError']()).toBe(true);
  });
});

function quotation(id: string, draftLines: readonly QuotationDraftLineResponse[] = []) {
  return {
    id,
    quotationNumber: null,
    status: 'DRAFT',
    currentRevision: 1,
    clientId: 'client-1',
    updatedAt: '2026-08-10T00:00:00Z',
    draftValidityDays: 5,
    draftDepositPercent: 50,
    draftNotes: null,
    draftLines,
    versions: [],
  };
}

function version() {
  return {
    id: 'version-1',
    quotationNumber: 'COT-2026-000001',
    revision: 1,
    issuedAt: '2026-08-10T00:00:00Z',
    expiresOn: '2026-08-15',
    clientName: 'Cliente',
    clientPhone: '55 1234 5678',
    subtotal: 300,
    total: 300,
    requiredDeposit: 150,
    notes: null,
    lines: [],
  };
}
