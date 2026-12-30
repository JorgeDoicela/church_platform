import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PublicChurchMinistry } from './public-ministry.models';

@Injectable({ providedIn: 'root' })
export class PublicMinistriesService {
  private readonly http = inject(HttpClient);
  private cache$: Observable<readonly PublicChurchMinistry[]> | null = null;

  listActive(forceRefresh = false): Observable<readonly PublicChurchMinistry[]> {
    if (!forceRefresh && this.cache$) {
      return this.cache$;
    }

    this.cache$ = this.http
      .get<readonly PublicChurchMinistry[]>(`${environment.apiBaseUrl}/public/ministries`)
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));

    return this.cache$;
  }

  invalidateCache(): void {
    this.cache$ = null;
  }
}
