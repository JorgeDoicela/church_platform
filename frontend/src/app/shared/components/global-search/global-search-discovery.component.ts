import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  PublicSearchLiveHighlight,
  StaticSiteSearchItem
} from '../../search/global-search.models';
import { GlobalSearchIconComponent } from './global-search-icons.component';

@Component({
  selector: 'app-global-search-discovery',
  standalone: true,
  imports: [GlobalSearchIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './global-search-results.component.scss',
  template: `
    <div class="gs-sections">
      @if (liveHighlight(); as live) {
        <div class="gs-group">
          <div class="gs-group-header">
            <span class="gs-section-label">
              {{ live.status === 'Live' ? 'Transmisión en directo' : 'Próxima transmisión' }}
            </span>
          </div>
          <button
            type="button"
            class="gs-sermon-row gs-highlight-row"
            role="option"
            id="gs-option-0"
            [attr.aria-selected]="activeIndex() === 0"
            [class.is-active]="activeIndex() === 0"
            (mouseenter)="activeIndexChange.emit(0)"
            (click)="liveSelected.emit(live)">
            <app-global-search-icon class="gs-item-icon gs-live-icon" name="live" />
            <div class="gs-row-content">
              <div class="gs-row-top">
                <span class="gs-row-title font-heading">{{ live.title }}</span>
                <span class="gs-live-tag font-heading">
                  {{ live.status === 'Live' ? 'EN VIVO' : 'PROGRAMADA' }}
                </span>
              </div>
              <p class="gs-row-subtitle">
                {{ live.status === 'Live' ? 'Conéctate ahora a la transmisión oficial' : 'Ver detalles y recordatorio de la transmisión' }}
              </p>
            </div>
          </button>
        </div>
      }

      <div class="gs-group">
        <div class="gs-group-header">
          <span class="gs-section-label">Enlaces rápidos</span>
        </div>
        <div class="gs-link-list">
          @for (item of featuredShortcuts(); track item.id; let sIdx = $index) {
            @let flatIdx = shortcutsStartIndex() + sIdx;
            <button
              type="button"
              class="gs-quick-link"
              role="option"
              [id]="'gs-option-' + flatIdx"
              [attr.aria-selected]="activeIndex() === flatIdx"
              [class.is-active]="activeIndex() === flatIdx"
              (mouseenter)="activeIndexChange.emit(flatIdx)"
              (click)="siteSelected.emit(item)">
              <svg class="gs-lead-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
              <span class="gs-quick-title font-heading">{{ item.title }}</span>
            </button>
          }
        </div>
      </div>
    </div>
  `
})
export class GlobalSearchDiscoveryComponent {
  readonly activeIndex = input.required<number>();
  readonly liveHighlight = input<PublicSearchLiveHighlight | null>(null);
  readonly featuredShortcuts = input.required<readonly StaticSiteSearchItem[]>();

  readonly activeIndexChange = output<number>();
  readonly liveSelected = output<PublicSearchLiveHighlight>();
  readonly siteSelected = output<StaticSiteSearchItem>();

  protected readonly shortcutsStartIndex = computed(() => (this.liveHighlight() ? 1 : 0));
}
