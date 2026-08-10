import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ProductCatalogApi } from './product-catalog-api';

describe('ProductCatalogApi', () => {
  let api: ProductCatalogApi;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ProductCatalogApi);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('queries the product-owned catalog page contract', () => {
    api.listProducts({
      search: ' pastel ',
      familyId: 'family-1',
      activeState: 'ACTIVE',
      page: 2,
      size: 20,
      sort: 'NAME',
    }).subscribe();

    const request = httpTesting.expectOne((candidate) => candidate.url === '/api/v1/products');

    expect(request.request.params.get('search')).toBe('pastel');
    expect(request.request.params.get('familyId')).toBe('family-1');
    expect(request.request.params.get('activeState')).toBe('ACTIVE');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('size')).toBe('20');
    expect(request.request.params.get('sort')).toBe('NAME');
  });
});
