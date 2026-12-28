import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PublicDonationsOverview } from '../models/donations.models';

@Injectable({ providedIn: 'root' })
export class PublicDonationsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/public/donations`;

  getOverview(): Observable<PublicDonationsOverview> {
    return this.http.get<PublicDonationsOverview>(this.baseUrl);
  }
}
