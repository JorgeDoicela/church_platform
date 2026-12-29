import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ChurchEventAdmin,
  CreateChurchEventRequest,
  EventStatus,
  ReorderChurchEventsRequest,
  UpdateChurchEventRequest,
  UploadedEventImageResponse
} from '../models/events-admin.models';

@Injectable({ providedIn: 'root' })
export class EventsAdminApiService {
  private readonly http = inject(HttpClient);

  list(
    ministryId: string,
    filters?: {
      readonly status?: EventStatus;
      readonly upcomingOnly?: boolean;
      readonly search?: string;
    }
  ): Observable<readonly ChurchEventAdmin[]> {
    let params = new HttpParams();
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    if (filters?.upcomingOnly !== undefined) {
      params = params.set('upcomingOnly', String(filters.upcomingOnly));
    }
    if (filters?.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }

    return this.http.get<readonly ChurchEventAdmin[]>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/events`,
      { params }
    );
  }

  create(ministryId: string, payload: CreateChurchEventRequest): Observable<ChurchEventAdmin> {
    return this.http.post<ChurchEventAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/events`,
      payload
    );
  }

  update(ministryId: string, eventId: string, payload: UpdateChurchEventRequest): Observable<ChurchEventAdmin> {
    return this.http.put<ChurchEventAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/events/${eventId}`,
      payload
    );
  }

  publish(ministryId: string, eventId: string): Observable<ChurchEventAdmin> {
    return this.http.post<ChurchEventAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/events/${eventId}/publish`,
      {}
    );
  }

  unpublish(ministryId: string, eventId: string): Observable<ChurchEventAdmin> {
    return this.http.post<ChurchEventAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/events/${eventId}/unpublish`,
      {}
    );
  }

  cancel(ministryId: string, eventId: string): Observable<ChurchEventAdmin> {
    return this.http.post<ChurchEventAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/events/${eventId}/cancel`,
      {}
    );
  }

  reorder(ministryId: string, payload: ReorderChurchEventsRequest): Observable<readonly ChurchEventAdmin[]> {
    return this.http.put<readonly ChurchEventAdmin[]>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/events/reorder`,
      payload
    );
  }

  uploadCoverImage(
    ministryId: string,
    file: File,
    slug?: string
  ): Observable<UploadedEventImageResponse> {
    const formData = new FormData();
    formData.append('file', file);

    let params = new HttpParams();
    if (slug?.trim()) {
      params = params.set('slug', slug.trim());
    }

    return this.http.post<UploadedEventImageResponse>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/events/cover-image`,
      formData,
      { params }
    );
  }

  delete(ministryId: string, eventId: string): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/events/${eventId}`
    );
  }
}
