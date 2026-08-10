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
  });

  it('creates a product with the product-owned request contract', async () => {
    const fixture = TestBed.createComponent(ProductEditorPage);
    httpTesting.expectOne('/api/v1/product-families').flush([
      { id: 'family-1', code: 'pasteles', displayName: 'Pasteles' },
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
    });

    await fixture.whenStable();

    expect(router.url).toBe('/productos');
  });
});
