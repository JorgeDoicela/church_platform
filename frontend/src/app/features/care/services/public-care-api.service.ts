import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CareRequestSubmittedResponse,
  PublicCareGuideDetail,
  PublicPastoralOverview,
  SubmitCareRequestPayload
} from '../models/care.models';

@Injectable({ providedIn: 'root' })
export class PublicCareApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/public/pastoral`;

  getOverview(): Observable<PublicPastoralOverview> {
    return this.http.get<PublicPastoralOverview>(this.baseUrl);
  }

  getGuideBySlug(slug: string): Observable<PublicCareGuideDetail> {
    return this.http.get<PublicCareGuideDetail>(`${this.baseUrl}/guides/${encodeURIComponent(slug)}`);
  }

  submitRequest(payload: SubmitCareRequestPayload): Observable<CareRequestSubmittedResponse> {
    return this.http.post<CareRequestSubmittedResponse>(`${this.baseUrl}/requests`, payload);
  }
}
