import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { ProductEditorPage } from './product-editor-page';

describe('ProductEditorPage', () => {
  let httpTesting: HttpTestingController;
  let router: Router;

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
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  it('creates a product with the product-owned request contract', async () => {
    const fixture = TestBed.createComponent(ProductEditorPage);
    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true },
    ]);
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
    request.flush({
      id: 'product-1',
      familyId: 'family-1',
      familyDisplayName: 'Pasteles',
      name: 'Pastel de vainilla',
      description: 'Pan vainilla',
      active: true,
      updatedAt: '2026-08-09T12:00:00Z',
      image: null,
      presentations: [],
    });

    await fixture.whenStable();

    expect(router.url).toBe('/productos');
  });

  it('renders representative Spanish accents in the product form', () => {
    const fixture = TestBed.createComponent(ProductEditorPage);
    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true },
    ]);
    fixture.componentInstance['product'].set(productDetail());
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Presentación');
    expect(text).toContain('Agregar presentación');
    expect(text).toContain('Imagen opcional');
  });

  it('shows family lifecycle state and confirms deactivation', () => {
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    const fixture = TestBed.createComponent(ProductEditorPage);
    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true },
      { id: 'family-2', code: 'galletas', displayName: 'Galletas', sortOrder: 2, active: false },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Pasteles');
    expect(fixture.nativeElement.textContent).toContain('Activa');
    expect(fixture.nativeElement.textContent).toContain('Galletas');
    expect(fixture.nativeElement.textContent).toContain('Inactiva');

    fixture.componentInstance['toggleFamily']({ id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true });

    expect(confirm).toHaveBeenCalledWith('Desactivar la familia Pasteles?');
    const deactivate = httpTesting.expectOne('/api/v1/product-families/family-1/deactivate');
    expect(deactivate.request.method).toBe('POST');
    deactivate.flush({ id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: false });
    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: false },
    ]);
  });

  it('excludes inactive families from new product selection', () => {
    const fixture = TestBed.createComponent(ProductEditorPage);
    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true },
      { id: 'family-2', code: 'galletas', displayName: 'Galletas', sortOrder: 2, active: false },
    ]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Pasteles');
    expect(text).toContain('Galletas');
    expect(fixture.componentInstance['selectableFamilies']().map((family) => family.id)).toEqual(['family-1']);
  });

  it('confirms presentation deactivation and refreshes the product detail', () => {
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    const fixture = TestBed.createComponent(ProductEditorPage);
    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true },
    ]);
    fixture.componentInstance['product'].set(productDetail());

    fixture.componentInstance['togglePresentation']('presentation-1', true);

    expect(confirm).toHaveBeenCalledWith('Desactivar esta presentación?');
    const deactivate = httpTesting.expectOne('/api/v1/products/product-1/presentations/presentation-1/deactivate');
    expect(deactivate.request.method).toBe('POST');
    deactivate.flush({ id: 'presentation-1', label: '18 cm', currentPrice: 300, active: false });
    httpTesting.expectOne('/api/v1/products/product-1').flush({
      ...productDetail(),
      presentations: [{ id: 'presentation-1', label: '18 cm', currentPrice: 300, active: false }],
    });
  });

  it('previews selected and uploaded product images and revokes temporary object URLs', () => {
    const createUrl = vi.spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:selected')
      .mockReturnValueOnce('blob:persisted');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(ProductEditorPage);
    const input = document.createElement('input');
    const file = new File(['image'], 'pastel.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file] });

    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true },
    ]);
    fixture.componentInstance['product'].set(productDetail());

    fixture.componentInstance['uploadImage']({ target: input } as unknown as Event);

    expect(fixture.componentInstance['imagePreviewUrl']()).toBe('blob:selected');
    const upload = httpTesting.expectOne('/api/v1/products/product-1/image');
    expect(upload.request.method).toBe('PUT');
    upload.flush({ id: 'product-1', contentType: 'image/png', originalFilename: 'pastel.png', sizeBytes: 5 });
    httpTesting.expectOne('/api/v1/products/product-1').flush({
      ...productDetail(),
      hasImage: true,
      image: { id: 'product-1', contentType: 'image/png', originalFilename: 'pastel.png', sizeBytes: 5 },
    });
    httpTesting.expectOne('/api/v1/products/product-1/image').flush(new Blob(['image'], { type: 'image/png' }));

    expect(createUrl).toHaveBeenCalledTimes(2);
    expect(revokeUrl).toHaveBeenCalledWith('blob:selected');
    expect(fixture.componentInstance['imagePreviewUrl']()).toBe('blob:persisted');

    fixture.destroy();

    expect(revokeUrl).toHaveBeenCalledWith('blob:persisted');
  });
});

function productDetail() {
  return {
    id: 'product-1',
    familyId: 'family-1',
    familyDisplayName: 'Pasteles',
    name: 'Pastel',
    description: null,
    active: true,
    hasImage: false,
    updatedAt: '2026-08-09T12:00:00Z',
    image: null,
    presentations: [{ id: 'presentation-1', label: '18 cm', currentPrice: 300, active: true }],
  };
}
