import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  DonationChannelAdmin,
  DonationFaqAdmin,
  DonationFundAdmin,
  UploadedQrImageResponse,
  UpsertDonationChannelRequest,
  UpsertDonationFaqRequest,
  UpsertDonationFundRequest
} from '../models/donations-admin.models';

@Injectable({ providedIn: 'root' })
export class DonationsAdminApiService {
  private readonly http = inject(HttpClient);

  private base(ministryId: string): string {
    return `${environment.apiBaseUrl}/ministries/${ministryId}/donations`;
  }

  // Channels
  listChannels(ministryId: string): Observable<readonly DonationChannelAdmin[]> {
    return this.http.get<readonly DonationChannelAdmin[]>(`${this.base(ministryId)}/channels`);
  }

  createChannel(ministryId: string, body: UpsertDonationChannelRequest): Observable<DonationChannelAdmin> {
    return this.http.post<DonationChannelAdmin>(`${this.base(ministryId)}/channels`, body);
  }

  updateChannel(ministryId: string, id: string, body: UpsertDonationChannelRequest): Observable<DonationChannelAdmin> {
    return this.http.put<DonationChannelAdmin>(`${this.base(ministryId)}/channels/${id}`, body);
  }

  toggleChannelActive(ministryId: string, id: string, active: boolean): Observable<DonationChannelAdmin> {
    const action = active ? 'activate' : 'deactivate';
    return this.http.post<DonationChannelAdmin>(`${this.base(ministryId)}/channels/${id}/${action}`, {});
  }

  deleteChannel(ministryId: string, id: string): Observable<void> {
    return this.http.delete<void>(`${this.base(ministryId)}/channels/${id}`);
  }

  uploadQrImage(ministryId: string, file: File, slug?: string): Observable<UploadedQrImageResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const query = slug ? `?slug=${encodeURIComponent(slug)}` : '';
    return this.http.post<UploadedQrImageResponse>(`${this.base(ministryId)}/channels/qr-image${query}`, formData);
  }

  // Funds
  listFunds(ministryId: string): Observable<readonly DonationFundAdmin[]> {
    return this.http.get<readonly DonationFundAdmin[]>(`${this.base(ministryId)}/funds`);
  }

  createFund(ministryId: string, body: UpsertDonationFundRequest): Observable<DonationFundAdmin> {
    return this.http.post<DonationFundAdmin>(`${this.base(ministryId)}/funds`, body);
  }

  updateFund(ministryId: string, id: string, body: UpsertDonationFundRequest): Observable<DonationFundAdmin> {
    return this.http.put<DonationFundAdmin>(`${this.base(ministryId)}/funds/${id}`, body);
  }

  toggleFundActive(ministryId: string, id: string, active: boolean): Observable<DonationFundAdmin> {
    const action = active ? 'activate' : 'deactivate';
    return this.http.post<DonationFundAdmin>(`${this.base(ministryId)}/funds/${id}/${action}`, {});
  }

  deleteFund(ministryId: string, id: string): Observable<void> {
    return this.http.delete<void>(`${this.base(ministryId)}/funds/${id}`);
  }

  // FAQs
  listFaqs(ministryId: string): Observable<readonly DonationFaqAdmin[]> {
    return this.http.get<readonly DonationFaqAdmin[]>(`${this.base(ministryId)}/faqs`);
  }

  createFaq(ministryId: string, body: UpsertDonationFaqRequest): Observable<DonationFaqAdmin> {
    return this.http.post<DonationFaqAdmin>(`${this.base(ministryId)}/faqs`, body);
  }

  updateFaq(ministryId: string, id: string, body: UpsertDonationFaqRequest): Observable<DonationFaqAdmin> {
    return this.http.put<DonationFaqAdmin>(`${this.base(ministryId)}/faqs/${id}`, body);
  }

  toggleFaqActive(ministryId: string, id: string, active: boolean): Observable<DonationFaqAdmin> {
    const action = active ? 'activate' : 'deactivate';
    return this.http.post<DonationFaqAdmin>(`${this.base(ministryId)}/faqs/${id}/${action}`, {});
  }

  deleteFaq(ministryId: string, id: string): Observable<void> {
    return this.http.delete<void>(`${this.base(ministryId)}/faqs/${id}`);
  }
}
