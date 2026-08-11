import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

import { ProductEditorPage } from './product-editor-page';

describe('ProductEditorPage', () => {
  let httpTesting: HttpTestingController;
  let router: Router;
  let dialog: MatDialog;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductEditorPage],
      providers: [
        provideRouter([{ path: 'productos', component: ProductEditorPage }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    dialog = TestBed.inject(MatDialog);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  it('creates a product with the product-owned request contract', async () => {
    const fixture = TestBed.createComponent(ProductEditorPage);
    flushFamilies(httpTesting);
    fixture.componentInstance['product'].set(productDetail());
    fixture.detectChanges();

    fixture.componentInstance['form'].setValue({
      familyId: 'family-1',
      name: 'Pastel de vainilla',
      description: 'Pan vainilla',
    });
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    const request = httpTesting.expectOne('/api/v1/products');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      familyId: 'family-1',
      name: 'Pastel de vainilla',
      description: 'Pan vainilla',
    });
    request.flush(productDetail());

    await fixture.whenStable();

    expect(router.url).toBe('/productos');
  });

  it('renders representative Spanish accents and selector actions', () => {
    const fixture = TestBed.createComponent(ProductEditorPage);
    flushFamilies(httpTesting);
    fixture.componentInstance['product'].set(productDetail());
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    const compiled = fixture.nativeElement as HTMLElement;

    expect(text).toContain('Presentación');
    expect(compiled.querySelector('[aria-label="Crear presentación"]')).not.toBeNull();
    expect(text).toContain('Imagen opcional');
    expect(text).toContain('Seleccionar imagen');
  });

  it('keeps selected family state and creates a new family from the selector action', () => {
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of({ displayName: 'Gelatinas', sortOrder: 3 }) } as never);
    const fixture = TestBed.createComponent(ProductEditorPage);
    flushFamilies(httpTesting);

    fixture.componentInstance['createFamily']();

    const create = httpTesting.expectOne('/api/v1/product-families');
    expect(create.request.method).toBe('POST');
    create.flush({ id: 'family-3', code: 'gelatinas', displayName: 'Gelatinas', sortOrder: 3, active: true });
    httpTesting.expectOne('/api/v1/product-families').flush([
      family('family-1', 'Pasteles', true),
      family('family-3', 'Gelatinas', true),
    ]);

    expect(fixture.componentInstance['form'].controls.familyId.value).toBe('family-3');
  });

  it('updates the selected family when the selector changes before editing', () => {
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of({ displayName: 'Galletas finas', sortOrder: 2 }) } as never);
    const fixture = TestBed.createComponent(ProductEditorPage);
    flushFamilies(httpTesting);
    fixture.componentInstance['form'].controls.familyId.setValue('family-2');

    expect(fixture.componentInstance['selectedFamily']()?.id).toBe('family-2');

    fixture.componentInstance['editFamily']();

    const update = httpTesting.expectOne('/api/v1/product-families/family-2');
    expect(update.request.method).toBe('PUT');
    update.flush(family('family-2', 'Galletas finas', false));
    httpTesting.expectOne('/api/v1/product-families').flush([
      family('family-1', 'Pasteles', true),
      family('family-2', 'Galletas finas', false),
    ]);
  });

  it('disables selection-dependent actions when no family or presentation is selected', () => {
    const fixture = TestBed.createComponent(ProductEditorPage);
    flushFamilies(httpTesting);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[aria-label="Editar familia seleccionada"]').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[aria-label="Reactivar familia seleccionada"]').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[aria-label="Editar presentación seleccionada"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Reactivar presentación seleccionada"]')).toBeNull();
  });

  it('confirms family deactivation and refreshes without hard-delete behavior', () => {
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(true) } as never);
    const fixture = TestBed.createComponent(ProductEditorPage);
    flushFamilies(httpTesting);
    fixture.componentInstance['form'].controls.familyId.setValue('family-1');

    fixture.componentInstance['toggleSelectedFamily']();

    const deactivate = httpTesting.expectOne('/api/v1/product-families/family-1/deactivate');
    expect(deactivate.request.method).toBe('POST');
    httpTesting.expectNone('/api/v1/product-families/family-1');
    deactivate.flush(family('family-1', 'Pasteles', false));
    httpTesting.expectOne('/api/v1/product-families').flush([family('family-1', 'Pasteles', false)]);
  });

  it('reactivates and edits the selected presentation through product-owned endpoints', () => {
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of({ label: '23 cm', currentPrice: 450 }) } as never);
    const fixture = TestBed.createComponent(ProductEditorPage);
    flushFamilies(httpTesting);
    fixture.componentInstance['product'].set(productDetail(false, false));
    fixture.componentInstance['selectedPresentationId'].setValue('presentation-1');

    fixture.componentInstance['editPresentation']();

    const update = httpTesting.expectOne('/api/v1/products/product-1/presentations/presentation-1');
    expect(update.request.method).toBe('PUT');
    update.flush({ id: 'presentation-1', label: '23 cm', currentPrice: 450, active: false });
    httpTesting.expectOne('/api/v1/products/product-1').flush(productDetail(false, false));

    fixture.componentInstance['toggleSelectedPresentation']();
    const reactivate = httpTesting.expectOne('/api/v1/products/product-1/presentations/presentation-1/reactivate');
    expect(reactivate.request.method).toBe('POST');
    reactivate.flush({ id: 'presentation-1', label: '18 cm', currentPrice: 300, active: true });
    httpTesting.expectOne('/api/v1/products/product-1').flush(productDetail());
  });

  it('updates the selected presentation when the selector changes before editing', () => {
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of({ label: 'Docena', currentPrice: 240 }) } as never);
    const fixture = TestBed.createComponent(ProductEditorPage);
    flushFamilies(httpTesting);
    fixture.componentInstance['product'].set(productDetailWithPresentations());
    fixture.componentInstance['selectedPresentationId'].setValue('presentation-2');

    expect(fixture.componentInstance['selectedPresentation']()?.id).toBe('presentation-2');

    fixture.componentInstance['editPresentation']();

    const update = httpTesting.expectOne('/api/v1/products/product-1/presentations/presentation-2');
    expect(update.request.method).toBe('PUT');
    update.flush({ id: 'presentation-2', label: 'Docena', currentPrice: 240, active: true });
    httpTesting.expectOne('/api/v1/products/product-1').flush(productDetailWithPresentations());
  });

  it('previews selected image and uploads it after saving the product', async () => {
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:selected');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(ProductEditorPage);
    const input = document.createElement('input');
    const file = new File(['image'], 'pastel.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file] });

    flushFamilies(httpTesting);
    fixture.detectChanges();
    fixture.componentInstance['form'].setValue({
      familyId: 'family-1',
      name: 'Pastel con foto',
      description: '',
    });

    fixture.componentInstance['uploadImage']({ target: input } as unknown as Event);

    expect(fixture.componentInstance['imagePreviewUrl']()).toBe('blob:selected');
    httpTesting.expectNone('/api/v1/products/product-1/image');

    fixture.componentInstance['save']();

    const create = httpTesting.expectOne('/api/v1/products');
    expect(create.request.method).toBe('POST');
    create.flush(productDetail());

    const upload = httpTesting.expectOne('/api/v1/products/product-1/image');
    expect(upload.request.method).toBe('PUT');
    upload.flush({ id: 'product-1', contentType: 'image/png', originalFilename: 'pastel.png', sizeBytes: 5 });
    httpTesting.expectOne('/api/v1/products/product-1').flush(productDetail(true));

    await fixture.whenStable();

    expect(createUrl).toHaveBeenCalledWith(file);
    expect(revokeUrl).toHaveBeenCalledWith('blob:selected');
    expect(fixture.componentInstance['imagePreviewUrl']()).toBeNull();
    expect(router.url).toBe('/productos');
  });

  it('rejects images larger than 5 MB before sending them to the backend', () => {
    const fixture = TestBed.createComponent(ProductEditorPage);
    const input = document.createElement('input');
    const file = new File([new Uint8Array(5_242_881)], 'pastel.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file] });

    flushFamilies(httpTesting);

    fixture.componentInstance['uploadImage']({ target: input } as unknown as Event);

    expect(fixture.componentInstance['imageValidationError']()).toBe('La imagen debe pesar máximo 5 MB.');
    expect(fixture.componentInstance['pendingImageSelected']()).toBe(false);
    httpTesting.expectNone('/api/v1/products/product-1/image');
  });
});

function flushFamilies(httpTesting: HttpTestingController): void {
  httpTesting.expectOne('/api/v1/product-families').flush([
    family('family-1', 'Pasteles', true),
    family('family-2', 'Galletas', false),
  ]);
}

function family(id: string, displayName: string, active: boolean) {
  return { id, code: displayName.toLowerCase(), displayName, sortOrder: 1, active };
}

function productDetail(hasImage = false, presentationActive = true) {
  return {
    id: 'product-1',
    familyId: 'family-1',
    familyDisplayName: 'Pasteles',
    name: 'Pastel',
    description: null,
    active: true,
    hasImage,
    createdAt: '2026-08-09T12:00:00Z',
    updatedAt: '2026-08-09T12:00:00Z',
    image: hasImage ? { id: 'product-1', contentType: 'image/png', originalFilename: 'pastel.png', sizeBytes: 5 } : null,
    presentations: [{ id: 'presentation-1', label: '18 cm', currentPrice: 300, active: presentationActive }],
  };
}

function productDetailWithPresentations() {
  return {
    ...productDetail(),
    presentations: [
      { id: 'presentation-1', label: '18 cm', currentPrice: 300, active: true },
      { id: 'presentation-2', label: 'Docena', currentPrice: 240, active: true },
    ],
  };
}
