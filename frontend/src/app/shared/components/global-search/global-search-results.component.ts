import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import {
  HighlightSegment,
  PublicSermonSearchHit,
  RemoteSearchStatus,
  SiteSearchHit,
  StaticSiteSearchItem
} from '../../search/global-search.models';
import { buildHighlightSegments } from '../../search/search-highlight.utils';
import { LoaderComponent } from '../loader/loader.component';
import { GlobalSearchIconComponent } from './global-search-icons.component';

const DATE_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
});

@Component({
  selector: 'app-global-search-results',
  standalone: true,
  imports: [LoaderComponent, GlobalSearchIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './global-search-results.component.scss',
  template: `
    <div class="gs-sections">
      @if (trimmedQuery().length < 2) {
        @if (recentSearches().length > 0) {
          <div class="gs-group">
            <div class="gs-group-header">
              <span class="gs-section-label">Búsquedas recientes</span>
              <button type="button" class="gs-text-action" (click)="clearRecent.emit()">
                Limpiar
              </button>
            </div>
            <div class="gs-recent-row">
              @for (term of recentSearches(); track term) {
                <div class="gs-recent-chip">
                  <button type="button" class="gs-recent-select" (click)="applyRecent.emit(term)">
                    {{ term }}
                  </button>
                  <button
                    type="button"
                    class="gs-recent-remove"
                    [attr.aria-label]="'Quitar ' + term + ' del historial'"
                    (click)="removeRecent.emit(term)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              }
            </div>
          </div>
        }

        <div class="gs-group">
          <div class="gs-group-header">
            <span class="gs-section-label">Enlaces rápidos</span>
          </div>
          <div class="gs-link-list">
            @for (item of featuredShortcuts(); track item.id; let i = $index) {
              <button
                type="button"
                class="gs-quick-link"
                role="option"
                [id]="'gs-option-' + i"
                [attr.aria-selected]="activeIndex() === i"
                [class.is-active]="activeIndex() === i"
                (mouseenter)="activeIndexChange.emit(i)"
                (click)="siteSelected.emit(item)">
                <svg class="gs-lead-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
                <span class="gs-quick-title font-heading">{{ item.title }}</span>
              </button>
            }
          </div>
        </div>
      } @else {
        @if (remoteStatus() === 'error' && remoteError(); as errorMsg) {
          <div class="gs-inline-alert" role="alert">
            <span>{{ errorMsg }}</span>
            <button type="button" class="btn btn-secondary btn-sm" (click)="retryRemote.emit()">
              Reintentar
            </button>
          </div>
        }

        @if (sermonHits().length > 0) {
          <div class="gs-group">
            <div class="gs-group-header">
              <span class="gs-section-label">Sermones</span>
              <span class="gs-group-count">
                {{ totalSermons() }} {{ totalSermons() === 1 ? 'resultado' : 'resultados' }}
              </span>
            </div>

            <div class="gs-list">
              @for (sermon of sermonHits(); track sermon.id; let idx = $index) {
                <button
                  type="button"
                  class="gs-sermon-row"
                  role="option"
                  [id]="'gs-option-' + idx"
                  [attr.aria-selected]="activeIndex() === idx"
                  [class.is-active]="activeIndex() === idx"
                  (mouseenter)="activeIndexChange.emit(idx)"
                  (click)="sermonSelected.emit(sermon)">
                  <div class="gs-sermon-thumb">
                    @if (sermon.thumbnailUrl) {
                      <img [src]="sermon.thumbnailUrl" [alt]="sermon.title" loading="lazy" decoding="async" />
                    } @else {
                      <div class="gs-sermon-thumb-fallback" aria-hidden="true">
                        <app-global-search-icon name="book" />
                      </div>
                    }
                  </div>

                  <div class="gs-row-content">
                    <div class="gs-row-top">
                      <span class="gs-row-title font-heading">
                        @for (seg of highlight(sermon.title); track $index) {
                          @if (seg.matched) {
                            <mark class="gs-mark">{{ seg.text }}</mark>
                          } @else {
                            <span>{{ seg.text }}</span>
                          }
                        }
                      </span>
                      @if (sermon.durationSeconds) {
                        <span class="gs-row-meta">{{ formatDuration(sermon.durationSeconds) }}</span>
                      }
                    </div>

                    <div class="gs-sermon-details">
                      <span>
                        @for (seg of highlight(sermon.speakerName); track $index) {
                          @if (seg.matched) {
                            <mark class="gs-mark">{{ seg.text }}</mark>
                          } @else {
                            <span>{{ seg.text }}</span>
                          }
                        }
                      </span>

                      @if (sermon.scriptureReference) {
                        <span class="gs-sep" aria-hidden="true">&middot;</span>
                        <span>
                          @for (seg of highlight(sermon.scriptureReference); track $index) {
                            @if (seg.matched) {
                              <mark class="gs-mark">{{ seg.text }}</mark>
                            } @else {
                              <span>{{ seg.text }}</span>
                            }
                          }
                        </span>
                      }

                      @if (sermon.seriesTitle) {
                        <span class="gs-sep" aria-hidden="true">&middot;</span>
                        <span class="gs-series-label">{{ sermon.seriesTitle }}</span>
                      }

                      <span class="gs-sep" aria-hidden="true">&middot;</span>
                      <span>{{ formatDate(sermon.preachedOn) }}</span>
                    </div>
                  </div>
                </button>
              }

              @if (hasCatalogOverflowLink()) {
                @let linkIdx = sermonCatalogLinkIndex();
                <button
                  type="button"
                  class="gs-quick-link gs-catalog-more"
                  role="option"
                  [id]="'gs-option-' + linkIdx"
                  [attr.aria-selected]="activeIndex() === linkIdx"
                  [class.is-active]="activeIndex() === linkIdx"
                  (mouseenter)="activeIndexChange.emit(linkIdx)"
                  (click)="openCatalog.emit()">
                  <svg class="gs-lead-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                  <span class="gs-quick-title font-heading">
                    Ver los {{ totalSermons() }} sermones para «{{ trimmedQuery() }}»
                  </span>
                </button>
              }
            </div>
          </div>
        }

        @if (siteHits().length > 0) {
          <div class="gs-group">
            <div class="gs-group-header">
              <span class="gs-section-label">En el sitio</span>
            </div>

            <div class="gs-link-list">
              @for (hit of siteHits(); track hit.item.id; let sIdx = $index) {
                @let flatIdx = siteHitsStartIndex() + sIdx;
                <button
                  type="button"
                  class="gs-quick-link gs-site-hit"
                  role="option"
                  [id]="'gs-option-' + flatIdx"
                  [attr.aria-selected]="activeIndex() === flatIdx"
                  [class.is-active]="activeIndex() === flatIdx"
                  (mouseenter)="activeIndexChange.emit(flatIdx)"
                  (click)="siteSelected.emit(hit.item)">
                  <svg class="gs-lead-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                  <div class="gs-row-content">
                    <div class="gs-row-top">
                      <span class="gs-quick-title font-heading">
                        @for (seg of highlight(hit.item.title); track $index) {
                          @if (seg.matched) {
                            <mark class="gs-mark">{{ seg.text }}</mark>
                          } @else {
                            <span>{{ seg.text }}</span>
                          }
                        }
                      </span>
                      <span class="gs-row-meta">{{ hit.item.categoryLabel }}</span>
                    </div>
                    <p class="gs-row-subtitle">
                      @for (seg of highlight(hit.item.subtitle); track $index) {
                        @if (seg.matched) {
                          <mark class="gs-mark">{{ seg.text }}</mark>
                        } @else {
                          <span>{{ seg.text }}</span>
                        }
                      }
                    </p>
                  </div>
                </button>
              }
            </div>
          </div>
        }

        @if (!hasAnyResults() && remoteStatus() === 'loading') {
          <div class="gs-loading-state" role="status" aria-live="polite">
            <app-loader mode="block" size="sm" tone="brand" label="Buscando en sermones y secciones..." />
          </div>
        }

        @if (!hasAnyResults() && remoteStatus() !== 'loading') {
          <div class="gs-empty-state" role="status" aria-live="polite">
            <p class="gs-empty-title font-heading">
              Sin coincidencias para «{{ trimmedQuery() }}»
            </p>
            <p class="gs-empty-copy">
              Prueba con un libro bíblico (como Romanos o Juan), el nombre de un predicador o una sección como Horarios o Donaciones.
            </p>
            <div class="gs-empty-actions">
              <button type="button" class="btn btn-secondary btn-sm" (click)="clearSearch.emit()">
                Nueva búsqueda
              </button>
              <button type="button" class="btn btn-primary btn-sm" (click)="openCatalog.emit()">
                Explorar sermones
              </button>
            </div>
          </div>
        }
      }
    </div>
  `
})
export class GlobalSearchResultsComponent {
  readonly trimmedQuery = input.required<string>();
  readonly activeIndex = input.required<number>();
  readonly recentSearches = input.required<readonly string[]>();
  readonly featuredShortcuts = input.required<readonly StaticSiteSearchItem[]>();
  readonly sermonHits = input.required<readonly PublicSermonSearchHit[]>();
  readonly totalSermons = input.required<number>();
  readonly siteHits = input.required<readonly SiteSearchHit[]>();
  readonly hasAnyResults = input.required<boolean>();
  readonly hasCatalogOverflowLink = input.required<boolean>();
  readonly sermonCatalogLinkIndex = input.required<number>();
  readonly siteHitsStartIndex = input.required<number>();
  readonly remoteStatus = input.required<RemoteSearchStatus>();
  readonly remoteError = input.required<string | null>();

  readonly activeIndexChange = output<number>();
  readonly sermonSelected = output<PublicSermonSearchHit>();
  readonly siteSelected = output<StaticSiteSearchItem>();
  readonly openCatalog = output<void>();
  readonly applyRecent = output<string>();
  readonly removeRecent = output<string>();
  readonly clearRecent = output<void>();
  readonly retryRemote = output<void>();
  readonly clearSearch = output<void>();

  protected highlight(text: string): readonly HighlightSegment[] {
    return buildHighlightSegments(text, this.trimmedQuery());
  }

  protected formatDate(isoDate: string): string {
    const parsed = new Date(`${isoDate}T00:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? isoDate : DATE_FORMATTER.format(parsed);
  }

  protected formatDuration(seconds: number): string {
    const totalMinutes = Math.max(1, Math.round(seconds / 60));
    if (totalMinutes < 60) {
      return `${totalMinutes} min`;
    }
    const hours = Math.floor(totalMinutes / 60);
    const rem = totalMinutes % 60;
    return rem > 0 ? `${hours} h ${rem} min` : `${hours} h`;
  }
}
