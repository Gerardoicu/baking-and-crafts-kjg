import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, of, switchMap } from 'rxjs';

import { ClientApi } from './client-api';
import { QuotationApi } from '../quotations/quotation-api';
import { QuotationSummaryResponse } from '../quotations/quotation.models';
import { LoadingIndicator } from '../shell/loading-indicator';

@Component({
  selector: 'app-client-editor-page',
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, LoadingIndicator, ReactiveFormsModule, RouterLink],
  templateUrl: './client-editor-page.html',
  styleUrl: './client-editor-page.scss',
})
export class ClientEditorPage {
  private readonly api = inject(ClientApi);
  private readonly quotations = inject(QuotationApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly clientId = this.route.snapshot.paramMap.get('id');

  protected readonly isEditing = this.clientId !== null;
  protected readonly loading = signal(this.isEditing);
  protected readonly saving = signal(false);
  protected readonly saveError = signal(false);
  protected readonly quotationHistory = signal<readonly QuotationSummaryResponse[]>([]);
  protected readonly form = this.formBuilder.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.maxLength(40)]],
    birthday: ['', [Validators.required]],
    addresses: this.formBuilder.array([this.addressGroup(null)]),
  });

  constructor() {
    if (this.clientId !== null) {
      this.api.findClient(this.clientId).pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      ).subscribe({
        next: (client) => {
          this.addresses.clear();
          for (const address of client.addresses.length === 0 ? [{ id: null, label: '', addressText: '' }] : client.addresses) {
            this.addresses.push(this.addressGroup(address.id, address.label ?? '', address.addressText));
          }
          this.form.patchValue({
            name: client.name,
            phone: client.phone,
            birthday: client.birthday,
          });
          this.loadQuotationHistory(client.id);
        },
        error: () => this.saveError.set(true),
      });
    }
  }

  protected get addresses(): FormArray<ReturnType<ClientEditorPage['addressGroup']>> {
    return this.form.controls.addresses;
  }

  protected addAddress(): void {
    this.addresses.push(this.addressGroup(null));
  }

  protected removeAddress(index: number): void {
    this.addresses.removeAt(index);
  }

  protected save(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const request = {
      name: value.name,
      phone: value.phone,
      birthday: value.birthday,
      addresses: value.addresses
        .filter((address) => address.addressText.trim() !== '')
        .map((address, index) => ({
          id: address.id,
          label: address.label.trim() || null,
          addressText: address.addressText,
        })),
    };

    this.saving.set(true);
    this.saveError.set(false);
    of(this.clientId).pipe(
      switchMap((id) => id === null ? this.api.createClient(request) : this.api.updateClient(id, request)),
      finalize(() => this.saving.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => void this.router.navigateByUrl('/clientes'),
      error: () => this.saveError.set(true),
    });
  }

  private loadQuotationHistory(clientId: string): void {
    this.quotations.listQuotations(clientId, 0, 20).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (quotations) => this.quotationHistory.set(quotations.items),
      error: () => this.quotationHistory.set([]),
    });
  }

  private addressGroup(id: string | null, label = '', addressText = '') {
    return this.formBuilder.group({
      id: new FormControl<string | null>(id),
      label: [label, [Validators.maxLength(80)]],
      addressText: [addressText, [Validators.maxLength(500)]],
    });
  }
}
