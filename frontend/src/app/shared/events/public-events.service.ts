import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PublicChurchEvent } from './public-event.models';

@Injectable({ providedIn: 'root' })
export class PublicEventsService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<number, Observable<readonly PublicChurchEvent[]>>();

  listUpcoming(limit = 6, forceRefresh = false): Observable<readonly PublicChurchEvent[]> {
    if (!forceRefresh) {
      const cached = this.cache.get(limit);
      if (cached) {
        return cached;
      }
    }

    const params = new HttpParams().set('limit', String(limit));
    const request$ = this.http
      .get<readonly PublicChurchEvent[]>(`${environment.apiBaseUrl}/public/events`, { params })
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));

    this.cache.set(limit, request$);
    return request$;
  }

  invalidateCache(): void {
    this.cache.clear();
  }
}

