import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ProductCatalogPage } from './product-catalog-page';

describe('ProductCatalogPage', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCatalogPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  it('renders product rows from the reusable catalog response', () => {
    const fixture = TestBed.createComponent(ProductCatalogPage);

    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true },
    ]);
    httpTesting.expectOne((request) => request.url === '/api/v1/products').flush({
      items: [
        {
          id: 'product-1',
          name: 'Pastel de vainilla',
          familyId: 'family-1',
          familyDisplayName: 'Pasteles',
          active: true,
          hasImage: false,
          updatedAt: '2026-08-09T12:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Productos');
    expect(compiled.textContent).toContain('Pastel de vainilla');
    expect(compiled.textContent).toContain('Pasteles');
    expect(compiled.textContent).toContain('Activo');
  });

  it('shows a protected thumbnail for products with images and a KJG placeholder otherwise', () => {
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:product-1');
    const fixture = TestBed.createComponent(ProductCatalogPage);

    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles', sortOrder: 1, active: true },
    ]);
    httpTesting.expectOne((request) => request.url === '/api/v1/products').flush({
      items: [
        {
          id: 'product-1',
          name: 'Pastel con imagen',
          familyId: 'family-1',
          familyDisplayName: 'Pasteles',
          active: true,
          hasImage: true,
          updatedAt: '2026-08-09T12:00:00Z',
        },
        {
          id: 'product-2',
          name: 'Pastel sin imagen',
          familyId: 'family-1',
          familyDisplayName: 'Pasteles',
          active: true,
          hasImage: false,
          updatedAt: '2026-08-09T12:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
    });
    httpTesting.expectOne('/api/v1/products/product-1/image')
      .flush(new Blob(['image'], { type: 'image/png' }));
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(createUrl).toHaveBeenCalled();
    expect(compiled.querySelector<HTMLImageElement>('.product-thumbnail img')?.src).toContain('blob:product-1');
    expect(compiled.textContent).toContain('KJG');
  });
});
