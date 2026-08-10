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
  });

  it('renders product rows from the reusable catalog response', () => {
    const fixture = TestBed.createComponent(ProductCatalogPage);

    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles' },
    ]);
    httpTesting.expectOne((request) => request.url === '/api/v1/products').flush({
      items: [
        {
          id: 'product-1',
          name: 'Pastel de vainilla',
          familyId: 'family-1',
          familyDisplayName: 'Pasteles',
          active: true,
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
});
