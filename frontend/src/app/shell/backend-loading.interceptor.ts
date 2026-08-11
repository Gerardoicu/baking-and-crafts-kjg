import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';

import { BackendLoadingService } from './backend-loading.service';

export const backendLoadingInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/v1/')) {
    return next(request);
  }

  const loading = inject(BackendLoadingService);
  loading.start();

  return next(request).pipe(finalize(() => loading.finish()));
};
