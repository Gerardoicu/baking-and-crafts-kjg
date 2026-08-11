import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { QuotationListPage } from './quotation-list-page';

describe('QuotationListPage', () => {
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuotationListPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  it('shows required quotation list fields and state-specific actions', () => {
    const fixture = TestBed.createComponent(QuotationListPage);
    httpTesting.expectOne((request) => request.url === '/api/v1/quotations').flush({
      items: [
        {
          id: 'draft-1',
          quotationNumber: null,
          status: 'DRAFT',
          currentRevision: 1,
          clientId: 'client-1',
          clientName: 'Cliente borrador',
          clientPhone: '55 1111 2222',
          updatedAt: '2026-08-10T12:00:00Z',
          latestIssuedVersionId: null,
          latestIssuedRevision: null,
          latestIssuedAt: null,
          total: 300,
        },
        {
          id: 'issued-1',
          quotationNumber: 'COT-2026-000001',
          status: 'ISSUED',
          currentRevision: 2,
          clientId: 'client-2',
          clientName: 'Cliente expedida',
          clientPhone: '55 3333 4444',
          updatedAt: '2026-08-11T12:00:00Z',
          latestIssuedVersionId: 'version-1',
          latestIssuedRevision: 2,
          latestIssuedAt: '2026-08-11T12:00:00Z',
          total: 450,
        },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Borrador sin número');
    expect(text).toContain('Cliente borrador');
    expect(text).toContain('Teléfono (WhatsApp): 55 1111 2222');
    expect(text).toContain('Editar borrador');
    expect(text).toContain('COT-2026-000001');
    expect(text).toContain('Cliente expedida');
    expect(text).toContain('Descargar PDF');
    expect(text).toContain('WhatsApp');
    expect(text).toContain('Crear nueva versión');
    expect(text).not.toContain('Ver / crear nueva revisión');
  });

  it('downloads the latest issued PDF through the authenticated API service', () => {
    const fixture = TestBed.createComponent(QuotationListPage);
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:pdf');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.fn();
    vi.spyOn(document, 'createElement').mockReturnValue({ href: '', download: '', click } as unknown as HTMLAnchorElement);
    httpTesting.expectOne((request) => request.url === '/api/v1/quotations').flush({
      items: [issuedQuotation()],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });

    fixture.componentInstance['downloadPdf'](issuedQuotation());

    const pdf = httpTesting.expectOne('/api/v1/quotations/issued-1/versions/version-1/pdf');
    expect(pdf.request.method).toBe('GET');
    pdf.flush(new Blob(['pdf'], { type: 'application/pdf' }), {
      headers: { 'Content-Disposition': 'attachment; filename="COT-2026-000001-R2.pdf"' },
    });

    expect(createUrl).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revokeUrl).toHaveBeenCalledWith('blob:pdf');
  });

  it('opens WhatsApp for the latest issued version from the list', () => {
    const fixture = TestBed.createComponent(QuotationListPage);
    const click = vi.fn();
    vi.spyOn(document, 'createElement').mockReturnValue({
      href: '',
      target: '',
      rel: '',
      click,
    } as unknown as HTMLAnchorElement);
    httpTesting.expectOne((request) => request.url === '/api/v1/quotations').flush({
      items: [issuedQuotation()],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });

    fixture.componentInstance['shareByWhatsApp'](issuedQuotation());

    const share = httpTesting.expectOne('/api/v1/quotations/issued-1/versions/version-1/share');
    expect(share.request.method).toBe('GET');
    share.flush({
      message: 'Hola, comparto tu cotización.',
      whatsappUrl: 'https://wa.me/5215533334444?text=Hola',
      fallbackInstruction: 'Adjunta el PDF manualmente.',
    });

    expect(click).toHaveBeenCalled();
  });

  it('keeps PDF and WhatsApp actions visible and resolves the latest version when summary metadata is incomplete', () => {
    const fixture = TestBed.createComponent(QuotationListPage);
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:pdf');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const incomplete = {
      ...issuedQuotation(),
      latestIssuedVersionId: null,
      latestIssuedRevision: null,
      latestIssuedAt: null,
    };
    httpTesting.expectOne((request) => request.url === '/api/v1/quotations').flush({
      items: [incomplete],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Descargar PDF');
    expect(text).toContain('WhatsApp');

    const click = vi.fn();
    vi.spyOn(document, 'createElement').mockReturnValue({ href: '', download: '', click } as unknown as HTMLAnchorElement);

    fixture.componentInstance['downloadPdf'](incomplete);

    const detail = httpTesting.expectOne('/api/v1/quotations/issued-1');
    expect(detail.request.method).toBe('GET');
    detail.flush(issuedQuotationDetail());
    const pdf = httpTesting.expectOne('/api/v1/quotations/issued-1/versions/version-1/pdf');
    expect(pdf.request.method).toBe('GET');
    pdf.flush(new Blob(['pdf'], { type: 'application/pdf' }));

    expect(createUrl).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
  });

  it('creates a new version and navigates to the editable draft', () => {
    const fixture = TestBed.createComponent(QuotationListPage);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    httpTesting.expectOne((request) => request.url === '/api/v1/quotations').flush({
      items: [issuedQuotation()],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });

    fixture.componentInstance['createRevision'](issuedQuotation());

    const revision = httpTesting.expectOne('/api/v1/quotations/issued-1/revisions');
    expect(revision.request.method).toBe('POST');
    revision.flush({ id: 'issued-1' });

    expect(navigate).toHaveBeenCalledWith('/cotizaciones/issued-1/editar');
  });
});

function issuedQuotation() {
  return {
    id: 'issued-1',
    quotationNumber: 'COT-2026-000001',
    status: 'ISSUED',
    currentRevision: 2,
    clientId: 'client-2',
    clientName: 'Cliente expedida',
    clientPhone: '55 3333 4444',
    updatedAt: '2026-08-11T12:00:00Z',
    latestIssuedVersionId: 'version-1',
    latestIssuedRevision: 2,
    latestIssuedAt: '2026-08-11T12:00:00Z',
    total: 450,
  } as const;
}

function issuedQuotationDetail() {
  return {
    id: 'issued-1',
    quotationNumber: 'COT-2026-000001',
    status: 'ISSUED',
    currentRevision: 2,
    clientId: 'client-2',
    validityDays: 5,
    depositPercent: 50,
    notes: null,
    draftLines: [],
    versions: [
      {
        id: 'version-1',
        quotationNumber: 'COT-2026-000001',
        revision: 2,
        issuedAt: '2026-08-11T12:00:00Z',
        expiresOn: '2026-08-16',
        clientName: 'Cliente expedida',
        clientPhone: '55 3333 4444',
        depositPercent: 50,
        subtotal: 450,
        total: 450,
        depositAmount: 225,
        notes: null,
        lines: [],
      },
    ],
  };
}
