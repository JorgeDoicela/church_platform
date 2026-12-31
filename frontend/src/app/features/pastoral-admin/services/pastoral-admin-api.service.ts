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
  CareVideoAdmin,
  ResolvedCareVideoUrl,
  SaveCareGuidePayload,
  SaveCareVideoPayload,
  SaveScriptureCardPayload,
  SaveScriptureTopicPayload,
  ScriptureCardAdmin,
  ScriptureTopicAdmin,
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

  listScriptureTopics(ministryId: string): Observable<ScriptureTopicAdmin[]> {
    return this.http.get<ScriptureTopicAdmin[]>(`${this.base(ministryId)}/scripture-topics`);
  }

  createScriptureTopic(ministryId: string, payload: SaveScriptureTopicPayload): Observable<ScriptureTopicAdmin> {
    return this.http.post<ScriptureTopicAdmin>(`${this.base(ministryId)}/scripture-topics`, payload);
  }

  updateScriptureTopic(
    ministryId: string,
    topicId: string,
    payload: SaveScriptureTopicPayload
  ): Observable<ScriptureTopicAdmin> {
    return this.http.put<ScriptureTopicAdmin>(`${this.base(ministryId)}/scripture-topics/${topicId}`, payload);
  }

  deleteScriptureTopic(ministryId: string, topicId: string): Observable<void> {
    return this.http.delete<void>(`${this.base(ministryId)}/scripture-topics/${topicId}`);
  }

  createScriptureCard(
    ministryId: string,
    topicId: string,
    payload: SaveScriptureCardPayload
  ): Observable<ScriptureCardAdmin> {
    return this.http.post<ScriptureCardAdmin>(
      `${this.base(ministryId)}/scripture-topics/${topicId}/cards`,
      payload
    );
  }

  updateScriptureCard(
    ministryId: string,
    topicId: string,
    cardId: string,
    payload: SaveScriptureCardPayload
  ): Observable<ScriptureCardAdmin> {
    return this.http.put<ScriptureCardAdmin>(
      `${this.base(ministryId)}/scripture-topics/${topicId}/cards/${cardId}`,
      payload
    );
  }

  deleteScriptureCard(ministryId: string, topicId: string, cardId: string): Observable<void> {
    return this.http.delete<void>(`${this.base(ministryId)}/scripture-topics/${topicId}/cards/${cardId}`);
  }

  listVideos(ministryId: string, search?: string): Observable<CareVideoAdmin[]> {
    let params = new HttpParams();
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<CareVideoAdmin[]>(`${this.base(ministryId)}/videos`, { params });
  }

  resolveVideoUrl(ministryId: string, url: string): Observable<ResolvedCareVideoUrl> {
    return this.http.post<ResolvedCareVideoUrl>(`${this.base(ministryId)}/videos/resolve-url`, { url });
  }

  createVideo(ministryId: string, payload: SaveCareVideoPayload): Observable<CareVideoAdmin> {
    return this.http.post<CareVideoAdmin>(`${this.base(ministryId)}/videos`, payload);
  }

  updateVideo(ministryId: string, videoId: string, payload: SaveCareVideoPayload): Observable<CareVideoAdmin> {
    return this.http.put<CareVideoAdmin>(`${this.base(ministryId)}/videos/${videoId}`, payload);
  }

  uploadVideoThumbnail(ministryId: string, videoId: string, file: File): Observable<CareVideoAdmin> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<CareVideoAdmin>(`${this.base(ministryId)}/videos/${videoId}/thumbnail`, formData);
  }

  deleteVideo(ministryId: string, videoId: string): Observable<void> {
    return this.http.delete<void>(`${this.base(ministryId)}/videos/${videoId}`);
  }
}
