import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { backendLoadingInterceptor } from './backend-loading.interceptor';
import { BackendLoadingService } from './backend-loading.service';

describe('backendLoadingInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let loading: BackendLoadingService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([backendLoadingInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    loading = TestBed.inject(BackendLoadingService);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.useRealTimers();
  });

  it('shows loading while an API request is active and hides it when it completes', () => {
    http.get('/api/v1/products').subscribe();

    expect(loading.loading()).toBe(true);

    httpTesting.expectOne('/api/v1/products').flush({});

    expect(loading.loading()).toBe(false);
    expect(loading.visible()).toBe(true);
    expect(loading.fading()).toBe(true);

    vi.advanceTimersByTime(1000);

    expect(loading.visible()).toBe(false);
    expect(loading.fading()).toBe(false);
  });

  it('keeps the loader visible when another API request starts during the fade', () => {
    http.get('/api/v1/products').subscribe();
    httpTesting.expectOne('/api/v1/products').flush({});

    expect(loading.fading()).toBe(true);

    http.get('/api/v1/clients').subscribe();

    expect(loading.loading()).toBe(true);
    expect(loading.visible()).toBe(true);
    expect(loading.fading()).toBe(false);

    vi.advanceTimersByTime(1000);

    expect(loading.visible()).toBe(true);

    httpTesting.expectOne('/api/v1/clients').flush({});
    vi.advanceTimersByTime(1000);

    expect(loading.loading()).toBe(false);
    expect(loading.visible()).toBe(false);
  });

  it('ignores non-backend requests', () => {
    http.get('/assets/kjg-profile-avatar.png').subscribe();

    expect(loading.loading()).toBe(false);

    httpTesting.expectOne('/assets/kjg-profile-avatar.png').flush({});
  });
});
