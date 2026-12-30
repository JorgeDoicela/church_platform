import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ChurchMinistryAdmin,
  CreateChurchMinistryRequest,
  ReorderChurchMinistriesRequest,
  UpdateChurchMinistryRequest,
  UploadedMinistryImageResponse
} from '../models/ministries-admin.models';

@Injectable({ providedIn: 'root' })
export class MinistriesAdminApiService {
  private readonly http = inject(HttpClient);

  list(
    ministryId: string,
    filters?: {
      readonly isActive?: boolean;
      readonly search?: string;
    }
  ): Observable<readonly ChurchMinistryAdmin[]> {
    let params = new HttpParams();
    if (filters?.isActive !== undefined) {
      params = params.set('isActive', String(filters.isActive));
    }
    if (filters?.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }

    return this.http.get<readonly ChurchMinistryAdmin[]>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/church-ministries`,
      { params }
    );
  }

  create(ministryId: string, payload: CreateChurchMinistryRequest): Observable<ChurchMinistryAdmin> {
    return this.http.post<ChurchMinistryAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/church-ministries`,
      payload
    );
  }

  update(
    ministryId: string,
    churchMinistryId: string,
    payload: UpdateChurchMinistryRequest
  ): Observable<ChurchMinistryAdmin> {
    return this.http.put<ChurchMinistryAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/church-ministries/${churchMinistryId}`,
      payload
    );
  }

  activate(ministryId: string, churchMinistryId: string): Observable<ChurchMinistryAdmin> {
    return this.http.post<ChurchMinistryAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/church-ministries/${churchMinistryId}/activate`,
      {}
    );
  }

  deactivate(ministryId: string, churchMinistryId: string): Observable<ChurchMinistryAdmin> {
    return this.http.post<ChurchMinistryAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/church-ministries/${churchMinistryId}/deactivate`,
      {}
    );
  }

  reorder(
    ministryId: string,
    payload: ReorderChurchMinistriesRequest
  ): Observable<readonly ChurchMinistryAdmin[]> {
    return this.http.put<readonly ChurchMinistryAdmin[]>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/church-ministries/reorder`,
      payload
    );
  }

  uploadCoverImage(
    ministryId: string,
    file: File,
    slug?: string
  ): Observable<UploadedMinistryImageResponse> {
    const formData = new FormData();
    formData.append('file', file);

    let params = new HttpParams();
    if (slug?.trim()) {
      params = params.set('slug', slug.trim());
    }

    return this.http.post<UploadedMinistryImageResponse>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/church-ministries/cover-image`,
      formData,
      { params }
    );
  }

  delete(ministryId: string, churchMinistryId: string): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/church-ministries/${churchMinistryId}`
    );
  }
}
