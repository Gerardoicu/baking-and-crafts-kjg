import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  ClientActiveState,
  ClientDetailResponse,
  ClientPageResponse,
  ClientSaveRequest,
} from './client.models';

export interface ClientQuery {
  search: string;
  activeState: ClientActiveState;
  page: number;
  size: number;
}

@Injectable({ providedIn: 'root' })
export class ClientApi {
  private readonly http = inject(HttpClient);

  listClients(query: ClientQuery): Observable<ClientPageResponse> {
    let params = new HttpParams()
      .set('activeState', query.activeState)
      .set('page', query.page)
      .set('size', query.size);

    if (query.search.trim() !== '') {
      params = params.set('search', query.search.trim());
    }

    return this.http.get<ClientPageResponse>('/api/v1/clients', { params });
  }

  findClient(id: string): Observable<ClientDetailResponse> {
    return this.http.get<ClientDetailResponse>(`/api/v1/clients/${id}`);
  }

  createClient(request: ClientSaveRequest): Observable<ClientDetailResponse> {
    return this.http.post<ClientDetailResponse>('/api/v1/clients', request);
  }

  updateClient(id: string, request: ClientSaveRequest): Observable<ClientDetailResponse> {
    return this.http.put<ClientDetailResponse>(`/api/v1/clients/${id}`, request);
  }

  deactivateClient(id: string): Observable<ClientDetailResponse> {
    return this.http.post<ClientDetailResponse>(`/api/v1/clients/${id}/deactivate`, {});
  }

  reactivateClient(id: string): Observable<ClientDetailResponse> {
    return this.http.post<ClientDetailResponse>(`/api/v1/clients/${id}/reactivate`, {});
  }
}
