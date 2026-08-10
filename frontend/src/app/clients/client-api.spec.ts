import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ClientApi } from './client-api';

describe('ClientApi', () => {
  let api: ClientApi;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ClientApi);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('sends the single client phone field without a separate WhatsApp field', () => {
    api.createClient({
      name: 'Cliente Real',
      phone: '55 1234 5678',
      birthday: '1990-05-10',
      addresses: [{ id: null, label: 'Casa', addressText: 'Direccion' }],
    }).subscribe();

    const request = httpTesting.expectOne('/api/v1/clients');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'Cliente Real',
      phone: '55 1234 5678',
      birthday: '1990-05-10',
      addresses: [{ id: null, label: 'Casa', addressText: 'Direccion' }],
    });
    expect(request.request.body.addresses[0].sortOrder).toBeUndefined();
    request.flush({});
  });
});
