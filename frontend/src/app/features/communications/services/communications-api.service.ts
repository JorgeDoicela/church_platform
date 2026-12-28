import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CoordinationTask,
  CoordinationTaskStatus,
  CreateCoordinationTaskRequest,
  CreateFeaturedQuoteRequest,
  CreateMediaProjectRequest,
  FeaturedQuoteItem,
  MediaProject,
  UpdateFeaturedQuoteRequest
} from '../models/communications.models';

@Injectable({ providedIn: 'root' })
export class CommunicationsApiService {
  private readonly http = inject(HttpClient);

  private baseUrl(ministryId: string): string {
    return `${environment.apiBaseUrl}/ministries/${ministryId}/communications`;
  }

  listProjects(ministryId: string, includeArchived = false): Observable<MediaProject[]> {
    const params = new HttpParams().set('includeArchived', includeArchived);
    return this.http.get<MediaProject[]>(`${this.baseUrl(ministryId)}/projects`, { params });
  }

  createProject(ministryId: string, request: CreateMediaProjectRequest): Observable<MediaProject> {
    return this.http.post<MediaProject>(`${this.baseUrl(ministryId)}/projects`, request);
  }

  listTasks(ministryId: string, projectId?: string | null): Observable<CoordinationTask[]> {
    let params = new HttpParams();
    if (projectId) params = params.set('projectId', projectId);
    return this.http.get<CoordinationTask[]>(`${this.baseUrl(ministryId)}/tasks`, { params });
  }

  createTask(ministryId: string, request: CreateCoordinationTaskRequest): Observable<CoordinationTask> {
    return this.http.post<CoordinationTask>(`${this.baseUrl(ministryId)}/tasks`, request);
  }

  updateTaskStatus(ministryId: string, taskId: string, status: CoordinationTaskStatus): Observable<CoordinationTask> {
    return this.http.patch<CoordinationTask>(`${this.baseUrl(ministryId)}/tasks/${taskId}/status`, { status });
  }

  private quotesUrl(ministryId: string): string {
    return `${environment.apiBaseUrl}/ministries/${ministryId}/featured-quotes`;
  }

  listFeaturedQuotes(ministryId: string): Observable<FeaturedQuoteItem[]> {
    return this.http.get<FeaturedQuoteItem[]>(this.quotesUrl(ministryId));
  }

  createFeaturedQuote(ministryId: string, request: CreateFeaturedQuoteRequest): Observable<FeaturedQuoteItem> {
    return this.http.post<FeaturedQuoteItem>(this.quotesUrl(ministryId), request);
  }

  updateFeaturedQuote(
    ministryId: string,
    quoteId: string,
    request: UpdateFeaturedQuoteRequest
  ): Observable<FeaturedQuoteItem> {
    return this.http.put<FeaturedQuoteItem>(`${this.quotesUrl(ministryId)}/${quoteId}`, request);
  }

  activateFeaturedQuote(ministryId: string, quoteId: string): Observable<FeaturedQuoteItem> {
    return this.http.post<FeaturedQuoteItem>(`${this.quotesUrl(ministryId)}/${quoteId}/activate`, {});
  }

  deleteFeaturedQuote(ministryId: string, quoteId: string): Observable<void> {
    return this.http.delete<void>(`${this.quotesUrl(ministryId)}/${quoteId}`);
  }
}
