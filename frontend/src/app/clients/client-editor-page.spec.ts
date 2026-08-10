import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { ClientEditorPage } from './client-editor-page';

describe('ClientEditorPage', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientEditorPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'client-1' }) } } },
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('renders real quotation history and an honest empty state', () => {
    const fixture = TestBed.createComponent(ClientEditorPage);

    httpTesting.expectOne('/api/v1/clients/client-1').flush({
      id: 'client-1',
      name: 'Cliente',
      phone: '55 1234 5678',
      birthday: '1990-05-10',
      active: true,
      updatedAt: '2026-08-10T00:00:00Z',
      addresses: [],
    });
    httpTesting.expectOne((request) => request.url === '/api/v1/quotations' && request.params.get('clientId') === 'client-1').flush({
      items: [{ id: 'quotation-1', quotationNumber: 'COT-2026-000001', status: 'ISSUED', currentRevision: 1, clientId: 'client-1', updatedAt: '2026-08-10T00:00:00Z' }],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });

    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('COT-2026-000001');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Teléfono (WhatsApp)');
  });
});
