import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CareGuideAdmin,
  CareGuideCategory,
  CareGuideStatus,
  CareRequestAdmin,
  CareRequestStatus,
  CareRequestType,
  CareRequestUrgency,
  SaveCareGuidePayload,
  UpdateCareRequestTrackingPayload
} from '../models/pastoral-admin.models';

@Injectable({ providedIn: 'root' })
export class PastoralAdminApiService {
  private readonly http = inject(HttpClient);

  private base(ministryId: string): string {
    return `${environment.apiBaseUrl}/ministries/${ministryId}/pastoral`;
  }

  listGuides(
    ministryId: string,
    filters?: { category?: CareGuideCategory | null; status?: CareGuideStatus | null; search?: string }
  ): Observable<CareGuideAdmin[]> {
    let params = new HttpParams();
    if (filters?.category) {
      params = params.set('category', filters.category);
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    if (filters?.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }
    return this.http.get<CareGuideAdmin[]>(`${this.base(ministryId)}/guides`, { params });
  }

  createGuide(ministryId: string, payload: SaveCareGuidePayload): Observable<CareGuideAdmin> {
    return this.http.post<CareGuideAdmin>(`${this.base(ministryId)}/guides`, payload);
  }

  updateGuide(ministryId: string, guideId: string, payload: SaveCareGuidePayload): Observable<CareGuideAdmin> {
    return this.http.put<CareGuideAdmin>(`${this.base(ministryId)}/guides/${guideId}`, payload);
  }

  updateGuideStatus(ministryId: string, guideId: string, status: CareGuideStatus): Observable<CareGuideAdmin> {
    return this.http.patch<CareGuideAdmin>(`${this.base(ministryId)}/guides/${guideId}/status`, { status });
  }

  reorderGuides(ministryId: string, orderedIds: readonly string[]): Observable<CareGuideAdmin[]> {
    return this.http.put<CareGuideAdmin[]>(`${this.base(ministryId)}/guides/reorder`, { orderedIds });
  }

  deleteGuide(ministryId: string, guideId: string): Observable<void> {
    return this.http.delete<void>(`${this.base(ministryId)}/guides/${guideId}`);
  }

  listRequests(
    ministryId: string,
    filters?: {
      status?: CareRequestStatus | null;
      requestType?: CareRequestType | null;
      urgency?: CareRequestUrgency | null;
      search?: string;
    }
  ): Observable<CareRequestAdmin[]> {
    let params = new HttpParams();
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    if (filters?.requestType) {
      params = params.set('requestType', filters.requestType);
    }
    if (filters?.urgency) {
      params = params.set('urgency', filters.urgency);
    }
    if (filters?.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }
    return this.http.get<CareRequestAdmin[]>(`${this.base(ministryId)}/requests`, { params });
  }

  updateRequestTracking(
    ministryId: string,
    requestId: string,
    payload: UpdateCareRequestTrackingPayload
  ): Observable<CareRequestAdmin> {
    return this.http.patch<CareRequestAdmin>(`${this.base(ministryId)}/requests/${requestId}`, payload);
  }

  deleteRequest(ministryId: string, requestId: string): Observable<void> {
    return this.http.delete<void>(`${this.base(ministryId)}/requests/${requestId}`);
  }
}
