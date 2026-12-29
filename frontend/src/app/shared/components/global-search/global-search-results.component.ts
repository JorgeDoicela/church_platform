import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  HighlightSegment,
  PublicBroadcastSearchHit,
  PublicDonationSearchHit,
  PublicEventSearchHit,
  PublicScheduleSearchHit,
  PublicSeriesSearchHit,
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
  templateUrl: './global-search-results.component.html',
  styleUrl: './global-search-results.component.scss'
})
export class GlobalSearchResultsComponent {
  readonly trimmedQuery = input.required<string>();
  readonly activeIndex = input.required<number>();
  readonly broadcastHits = input.required<readonly PublicBroadcastSearchHit[]>();
  readonly totalBroadcasts = input.required<number>();
  readonly sermonHits = input.required<readonly PublicSermonSearchHit[]>();
  readonly totalSermons = input.required<number>();
  readonly seriesHits = input.required<readonly PublicSeriesSearchHit[]>();
  readonly totalSeries = input.required<number>();
  readonly eventHits = input.required<readonly PublicEventSearchHit[]>();
  readonly totalEvents = input.required<number>();
  readonly scheduleHits = input.required<readonly PublicScheduleSearchHit[]>();
  readonly totalSchedules = input.required<number>();
  readonly donationHits = input.required<readonly PublicDonationSearchHit[]>();
  readonly totalDonations = input.required<number>();
  readonly siteHits = input.required<readonly SiteSearchHit[]>();
  readonly hasAnyResults = input.required<boolean>();
  readonly hasCatalogOverflowLink = input.required<boolean>();
  readonly remoteStatus = input.required<RemoteSearchStatus>();
  readonly remoteError = input.required<string | null>();

  readonly activeIndexChange = output<number>();
  readonly broadcastSelected = output<PublicBroadcastSearchHit>();
  readonly sermonSelected = output<PublicSermonSearchHit>();
  readonly seriesSelected = output<PublicSeriesSearchHit>();
  readonly eventSelected = output<PublicEventSearchHit>();
  readonly scheduleSelected = output<PublicScheduleSearchHit>();
  readonly donationSelected = output<PublicDonationSearchHit>();
  readonly siteSelected = output<StaticSiteSearchItem>();
  readonly openCatalog = output<void>();
  readonly retryRemote = output<void>();

  protected readonly broadcastsStartIndex = computed(() => 0);
  protected readonly sermonsStartIndex = computed(() => this.broadcastHits().length);
  protected readonly sermonCatalogLinkIndex = computed(
    () => this.sermonsStartIndex() + this.sermonHits().length
  );
  protected readonly seriesStartIndex = computed(
    () => this.sermonCatalogLinkIndex() + (this.hasCatalogOverflowLink() ? 1 : 0)
  );
  protected readonly eventsStartIndex = computed(
    () => this.seriesStartIndex() + this.seriesHits().length
  );
  protected readonly schedulesStartIndex = computed(
    () => this.eventsStartIndex() + this.eventHits().length
  );
  protected readonly donationsStartIndex = computed(
    () => this.schedulesStartIndex() + this.scheduleHits().length
  );
  protected readonly siteHitsStartIndex = computed(
    () => this.donationsStartIndex() + this.donationHits().length
  );

  protected highlight(text: string): readonly HighlightSegment[] {
    return buildHighlightSegments(text, this.trimmedQuery());
  }

  protected formatDate(isoDate: string): string {
    const parsed = new Date(`${isoDate}T00:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? isoDate : DATE_FORMATTER.format(parsed);
  }

  protected formatTime(timeStr: string): string {
    const parts = timeStr.split(':');
    if (parts.length < 2) {
      return timeStr;
    }
    const hours = Number(parts[0]);
    const minutes = parts[1];
    if (Number.isNaN(hours)) {
      return timeStr;
    }
    const suffix = hours >= 12 ? 'p. m.' : 'a. m.';
    const h12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${h12}:${minutes} ${suffix}`;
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

  protected formatModality(modality: string): string {
    switch (modality) {
      case 'Online':
        return 'En línea';
      case 'Hybrid':
        return 'Presencial y en línea';
      default:
        return 'Presencial';
    }
  }

  protected formatBroadcastStatus(status: string): string {
    switch (status) {
      case 'Live':
        return 'EN VIVO';
      case 'Scheduled':
        return 'PROGRAMADA';
      default:
        return 'REPLAY';
    }
  }
}
