import { Injectable, computed, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class BackendLoadingService {
  private readonly activeRequests = signal(0);
  private hideTimeout: number | null = null;

  readonly loading = computed(() => this.activeRequests() > 0);
  readonly visible = signal(false);
  readonly fading = signal(false);

  start(): void {
    if (this.hideTimeout !== null) {
      window.clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
    this.visible.set(true);
    this.fading.set(false);
    this.activeRequests.update((count) => count + 1);
  }

  finish(): void {
    const nextCount = Math.max(0, this.activeRequests() - 1);
    this.activeRequests.set(nextCount);

    if (nextCount > 0) {
      return;
    }

    this.fading.set(true);
    this.hideTimeout = window.setTimeout(() => {
      this.visible.set(false);
      this.fading.set(false);
      this.hideTimeout = null;
    }, 1000);
  }
}
