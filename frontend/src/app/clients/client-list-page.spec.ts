import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ClientListPage } from './client-list-page';
import { ClientSummaryResponse } from './client.models';

describe('ClientListPage', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientListPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('deactivates an active client from the status chip without rendering a separate lifecycle action', () => {
    const fixture = TestBed.createComponent(ClientListPage);

    flushClients(httpTesting, client({ active: true }));
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.actions button')).toBeNull();

    compiled.querySelector<HTMLButtonElement>('.status')?.click();

    const deactivate = httpTesting.expectOne('/api/v1/clients/client-1/deactivate');
    expect(deactivate.request.method).toBe('POST');
    deactivate.flush(clientDetail({ active: false }));
    httpTesting.expectOne((request) => request.url === '/api/v1/clients').flush(emptyPage());
  });

  it('reactivates an inactive client from the status chip', () => {
    const fixture = TestBed.createComponent(ClientListPage);

    flushClients(httpTesting, client({ active: false }));
    fixture.detectChanges();

    const chip = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.status');
    expect(chip?.textContent).toContain('Inactivo');

    chip?.click();

    const reactivate = httpTesting.expectOne('/api/v1/clients/client-1/reactivate');
    expect(reactivate.request.method).toBe('POST');
    reactivate.flush(clientDetail({ active: true }));
    httpTesting.expectOne((request) => request.url === '/api/v1/clients').flush(emptyPage());
  });
});

function flushClients(httpTesting: HttpTestingController, item: ClientSummaryResponse): void {
  httpTesting.expectOne((request) => request.url === '/api/v1/clients').flush({
    items: [item],
    page: 0,
    size: 20,
    totalElements: 1,
    totalPages: 1,
  });
}

function client(overrides: Partial<ClientSummaryResponse>): ClientSummaryResponse {
  return {
    id: 'client-1',
    name: 'Ana Gomez',
    phone: '5551234567',
    birthday: '1990-08-10',
    active: true,
    updatedAt: '2026-08-10T12:00:00Z',
    ...overrides,
  };
}

function clientDetail(overrides: Partial<ClientSummaryResponse>) {
  return {
    ...client(overrides),
    addresses: [],
  };
}

function emptyPage() {
  return {
    items: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
  };
}
