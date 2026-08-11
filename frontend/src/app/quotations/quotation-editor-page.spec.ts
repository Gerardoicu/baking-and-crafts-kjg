import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

import { ProductDetailResponse } from '../products/product.models';
import { QuotationDetailResponse, QuotationDraftLineResponse } from './quotation.models';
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

  it('redirects a created draft and updates it on the next save without creating a duplicate', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    flushInitialLists(httpTesting);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nueva cotización');
    expect(fixture.nativeElement.textContent).toContain('Agregar línea');

    fixture.componentInstance['form'].setValue({
      clientId: 'client-1',
      validityDays: 5,
      expirationDate: localDateAfterDays(5),
      depositPercent: 50,
      notes: '',
    });
    fixture.componentInstance['lines'].set([{
      id: null,
      presentationId: 'presentation-1',
      productName: 'Pastel',
      presentationLabel: '18 cm',
      quotedUnitPrice: 300,
      quantity: 1,
      customizationNote: null,
    }]);

    fixture.componentInstance['saveDraft']();

    const create = httpTesting.expectOne('/api/v1/quotations');
    expect(create.request.method).toBe('POST');
    expect(create.request.body.validityDays).toBe(5);
    expect(create.request.body.lines[0]).toEqual({
      id: null,
      presentationId: 'presentation-1',
      quantity: 1,
      customizationNote: null,
    });
    create.flush(quotation('quotation-1', [draftLine({ id: 'line-1' })]));

    expect(navigate).toHaveBeenCalledWith('/cotizaciones/quotation-1/editar', { replaceUrl: true });

    fixture.componentInstance['saveDraft']();

    const update = httpTesting.expectOne('/api/v1/quotations/quotation-1/draft');
    expect(update.request.method).toBe('PUT');
    expect(update.request.body.lines[0].id).toBe('line-1');
    update.flush(quotation('quotation-1'));
  });

  it('edits a draft line quantity and note without changing presentation or quoted price', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    flushInitialLists(httpTesting);
    fixture.componentInstance['lines'].set([draftLine({ id: 'line-1', quantity: 1, customizationNote: null })]);

    fixture.componentInstance['startLineEdit'](0);
    fixture.componentInstance['lineEditForm'].setValue({ quantity: 3, customizationNote: 'Sin nuez' });
    fixture.componentInstance['saveLineEdit']();

    expect(fixture.componentInstance['lines']()[0]).toEqual({
      id: 'line-1',
      presentationId: 'presentation-1',
      productName: 'Pastel',
      presentationLabel: '18 cm',
      quotedUnitPrice: 300,
      quantity: 3,
      customizationNote: 'Sin nuez',
      sortOrder: 1,
    });
    expect(fixture.componentInstance['editingLineIndex']()).toBeNull();
  });

  it('shows revision creation instead of draft editing for issued quotations', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    flushInitialLists(httpTesting);

    fixture.componentInstance['applyQuotation']({
      ...quotation('quotation-1'),
      quotationNumber: 'COT-2026-000001',
      status: 'ISSUED',
      versions: [version()],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Cotización expedida');
    expect(fixture.nativeElement.textContent).toContain('Crear nueva versión');
    expect(fixture.nativeElement.textContent).toContain('Se creará un borrador editable sin modificar la versión expedida.');
    expect(fixture.nativeElement.textContent).not.toContain('Guardar borrador');

    fixture.componentInstance['newRevision']();
    const request = httpTesting.expectOne('/api/v1/quotations/quotation-1/revisions');
    expect(request.request.method).toBe('POST');
    request.flush(quotation('quotation-1'));
  });

  it('requires confirmation before issuing a quotation', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:issued-pdf');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.fn();
    vi.spyOn(document, 'createElement').mockReturnValue({
      href: '',
      download: '',
      click,
    } as unknown as HTMLAnchorElement);
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(true) } as never);
    flushInitialLists(httpTesting);
    fixture.componentInstance['applyQuotation'](quotation('quotation-1'));

    fixture.componentInstance['issue']();

    const issue = httpTesting.expectOne('/api/v1/quotations/quotation-1/issue');
    expect(issue.request.method).toBe('POST');
    issue.flush(version());
    const pdf = httpTesting.expectOne('/api/v1/quotations/quotation-1/versions/version-1/pdf');
    expect(pdf.request.method).toBe('GET');
    pdf.flush(new Blob(['pdf'], { type: 'application/pdf' }));
    httpTesting.expectOne('/api/v1/quotations/quotation-1').flush({
      ...quotation('quotation-1'),
      quotationNumber: 'COT-2026-000001',
      status: 'ISSUED',
      versions: [version()],
    });
    expect(click).toHaveBeenCalled();
  });

  it('does not issue when confirmation is canceled', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(false) } as never);
    flushInitialLists(httpTesting);
    fixture.componentInstance['applyQuotation'](quotation('quotation-1'));

    fixture.componentInstance['issue']();

    httpTesting.expectNone('/api/v1/quotations/quotation-1/issue');
  });

  it('offers product creation and selected-product editing while adding quotation lines', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open')
      .mockReturnValueOnce({ afterClosed: () => of({ familyId: 'family-1', name: 'Galletas', description: null }) } as never)
      .mockReturnValueOnce({ afterClosed: () => of({ familyId: 'family-1', name: 'Pastel actualizado', description: 'Con fruta' }) } as never);
    flushInitialLists(httpTesting);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[aria-label="Crear producto"]')).not.toBeNull();
    expect(compiled.querySelector('[aria-label="Editar producto seleccionado"]')).toBeNull();

    fixture.componentInstance['createLineProduct']();
    const create = httpTesting.expectOne('/api/v1/products');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({ familyId: 'family-1', name: 'Galletas', description: null });
    create.flush(productDetail([], { id: 'product-2', name: 'Galletas' }));
    httpTesting.expectOne((request) => request.url === '/api/v1/products')
      .flush({ items: [{ id: 'product-2', name: 'Galletas', familyId: 'family-1', familyDisplayName: 'Pasteles', active: true, hasImage: false, updatedAt: '2026-08-10T00:00:00Z' }], page: 0, size: 100, totalElements: 1, totalPages: 1 });
    expect(fixture.componentInstance['lineForm'].controls.productId.value).toBe('product-2');

    fixture.componentInstance['lineForm'].controls.productId.setValue('product-1');
    fixture.componentInstance['selectedProduct'].set(productDetail());
    fixture.detectChanges();

    expect(compiled.querySelector('[aria-label="Editar producto seleccionado"]')).not.toBeNull();

    fixture.componentInstance['editLineProduct']();
    const update = httpTesting.expectOne('/api/v1/products/product-1');
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual({ familyId: 'family-1', name: 'Pastel actualizado', description: 'Con fruta' });
    update.flush(productDetail([], { name: 'Pastel actualizado', description: 'Con fruta' }));
    httpTesting.expectOne((request) => request.url === '/api/v1/products')
      .flush({ items: [{ id: 'product-1', name: 'Pastel actualizado', familyId: 'family-1', familyDisplayName: 'Pasteles', active: true, hasImage: false, updatedAt: '2026-08-10T00:00:00Z' }], page: 0, size: 100, totalElements: 1, totalPages: 1 });
    expect(fixture.componentInstance['selectedProduct']()?.name).toBe('Pastel actualizado');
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

    flushInitialLists(httpTesting);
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

  it('opens WhatsApp after preparing the issued quotation share message', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    const click = vi.fn();
    vi.spyOn(document, 'createElement').mockReturnValue({
      href: '',
      target: '',
      rel: '',
      click,
    } as unknown as HTMLAnchorElement);

    flushInitialLists(httpTesting);
    fixture.componentInstance['applyQuotation']({
      ...quotation('quotation-1'),
      quotationNumber: 'COT-2026-000001',
      status: 'ISSUED',
      versions: [version()],
    });

    fixture.componentInstance['prepareShare']('version-1');

    const share = httpTesting.expectOne('/api/v1/quotations/quotation-1/versions/version-1/share');
    expect(share.request.method).toBe('GET');
    share.flush({
      message: 'Hola, comparto tu cotización.',
      whatsappUrl: 'https://wa.me/5215512345678?text=Hola',
      fallbackInstruction: 'Adjunta el PDF manualmente.',
    });

    expect(fixture.componentInstance['share']()?.message).toBe('Hola, comparto tu cotización.');
    expect(click).toHaveBeenCalled();
  });

  it('uses the currently selected presentation when editing from the quotation line controls', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of({ label: '23 cm', currentPrice: 420 }) } as never);

    flushInitialLists(httpTesting);
    fixture.componentInstance['selectedProduct'].set(productDetail());
    fixture.componentInstance['lineForm'].controls.presentationId.setValue('presentation-2');

    fixture.componentInstance['editLinePresentation']();

    const update = httpTesting.expectOne('/api/v1/products/product-1/presentations/presentation-2');
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual({ label: '23 cm', currentPrice: 420 });
    update.flush({ id: 'presentation-2', label: '23 cm', currentPrice: 420, active: true });
    httpTesting.expectOne('/api/v1/products/product-1').flush(productDetail([
      { id: 'presentation-1', label: '18 cm', currentPrice: 300, active: true },
      { id: 'presentation-2', label: '23 cm', currentPrice: 420, active: true },
    ]));

    expect(fixture.componentInstance['lineForm'].controls.presentationId.value).toBe('presentation-2');
  });

  it('creates a presentation from the quotation editor and keeps it selected', () => {
    const fixture = TestBed.createComponent(QuotationEditorPage);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of({ label: 'Docena', currentPrice: 240 }) } as never);

    flushInitialLists(httpTesting);
    fixture.componentInstance['selectedProduct'].set(productDetail());

    fixture.componentInstance['createLinePresentation']();

    const create = httpTesting.expectOne('/api/v1/products/product-1/presentations');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({ label: 'Docena', currentPrice: 240 });
    create.flush({ id: 'presentation-3', label: 'Docena', currentPrice: 240, active: true });
    httpTesting.expectOne('/api/v1/products/product-1').flush(productDetail([
      { id: 'presentation-1', label: '18 cm', currentPrice: 300, active: true },
      { id: 'presentation-3', label: 'Docena', currentPrice: 240, active: true },
    ]));

    expect(fixture.componentInstance['lineForm'].controls.presentationId.value).toBe('presentation-3');
  });
});

function flushInitialLists(httpTesting: HttpTestingController): void {
  httpTesting.expectOne((request) => request.url === '/api/v1/clients')
    .flush({ items: [{ id: 'client-1', name: 'Cliente', phone: '55 1234 5678', birthday: '1990-05-10', active: true, updatedAt: '2026-08-10T00:00:00Z' }], page: 0, size: 100, totalElements: 1, totalPages: 1 });
  httpTesting.expectOne('/api/v1/product-families')
    .flush([{ id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true }]);
  httpTesting.expectOne((request) => request.url === '/api/v1/products')
    .flush({ items: [], page: 0, size: 100, totalElements: 0, totalPages: 0 });
}

function localDateAfterDays(days: number): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    `${date.getMonth() + 1}`.padStart(2, '0'),
    `${date.getDate()}`.padStart(2, '0'),
  ].join('-');
}

function quotation(id: string, draftLines: readonly QuotationDraftLineResponse[] = []): QuotationDetailResponse {
  return {
    id,
    quotationNumber: null,
    status: 'DRAFT',
    currentRevision: 1,
    clientId: 'client-1',
    validityDays: 5,
    depositPercent: 50,
    notes: null,
    draftLines,
    versions: [],
  };
}

function draftLine(overrides: Partial<QuotationDraftLineResponse> = {}): QuotationDraftLineResponse {
  return {
    id: 'line-1',
    presentationId: 'presentation-1',
    productName: 'Pastel',
    presentationLabel: '18 cm',
    quotedUnitPrice: 300,
    quantity: 1,
    customizationNote: null,
    sortOrder: 1,
    ...overrides,
  };
}

function productDetail(
  presentations = [
    { id: 'presentation-1', label: '18 cm', currentPrice: 300, active: true },
    { id: 'presentation-2', label: '23 cm', currentPrice: 400, active: true },
  ],
  overrides: Partial<ProductDetailResponse> = {},
): ProductDetailResponse {
  return {
    id: 'product-1',
    name: 'Pastel',
    familyId: 'family-1',
    familyDisplayName: 'Pasteles',
    active: true,
    createdAt: '2026-08-10T00:00:00Z',
    updatedAt: '2026-08-10T00:00:00Z',
    description: null,
    image: null,
    presentations,
    ...overrides,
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
    depositPercent: 50,
    subtotal: 300,
    total: 300,
    depositAmount: 150,
    notes: null,
    lines: [],
  };
}
