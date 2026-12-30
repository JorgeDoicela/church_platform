import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  PublicDonationChannel,
  PublicDonationsOverview,
  RevealedDonationChannels
} from '../models/donations.models';

@Injectable({ providedIn: 'root' })
export class PublicDonationsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/public/donations`;
  private readonly apiOrigin = resolveApiOrigin(environment.apiBaseUrl);

  getOverview(): Observable<PublicDonationsOverview> {
    return this.http.get<PublicDonationsOverview>(this.baseUrl).pipe(
      map((overview) => ({
        ...overview,
        channels: overview.channels.map((ch) => this.normalizeChannelUrls(ch))
      }))
    );
  }

  revealChannels(turnstileToken: string): Observable<RevealedDonationChannels> {
    return this.http
      .post<RevealedDonationChannels>(`${this.baseUrl}/channels/reveal`, { turnstileToken })
      .pipe(
        map((response) => ({
          channels: response.channels.map((ch) => this.normalizeChannelUrls(ch))
        }))
      );
  }

  private normalizeChannelUrls(channel: PublicDonationChannel): PublicDonationChannel {
    if (!channel.qrImageUrl || !channel.qrImageUrl.startsWith('/api/') || !this.apiOrigin) {
      return channel;
    }

    return {
      ...channel,
      qrImageUrl: `${this.apiOrigin}${channel.qrImageUrl}`
    };
  }
}

function resolveApiOrigin(apiBaseUrl: string): string {
  try {
    const parsed = new URL(apiBaseUrl);
    return parsed.origin;
  } catch {
    return '';
  }
}
