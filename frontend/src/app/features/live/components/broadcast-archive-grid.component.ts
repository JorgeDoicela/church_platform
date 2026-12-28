import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { PublicBroadcast } from '../models/live.models';

@Component({
  selector: 'app-broadcast-archive-grid',
  standalone: true,
  imports: [DatePipe, RouterLink, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="archive-header">
      <div class="archive-title-group">
        <span class="public-eyebrow">ARCHIVO DE TRANSMISIONES</span>
        <h2 class="public-heading archive-heading">Prédicas y cultos anteriores</h2>
      </div>

      <div class="archive-search">
        <label for="archive-search-input" class="sr-only">Buscar prédica o serie</label>
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" stroke-linecap="round" />
        </svg>
        <input
          id="archive-search-input"
          type="search"
          class="search-input"
          [value]="searchTerm()"
          (input)="onSearchInput($event)"
          placeholder="Buscar por título, serie o pasaje..." />
      </div>
    </div>

    @if (items().length === 0) {
      @if (searchTerm().trim()) {
        <app-empty-state
          title="Sin resultados para tu búsqueda"
          description="Intenta con otro título, serie bíblica o nombre de predicador." />
      } @else {
        <div class="archive-welcome">
          <div class="welcome-copy">
            <h3 class="welcome-title">Nuestra videoteca de transmisiones se irá llenando aquí</h3>
            <p class="welcome-text">
              Cada culto transmitido en vivo quedará guardado automáticamente en este archivo con sus notas, pasaje bíblico y marcadores de tiempo.
            </p>
          </div>
          <div class="welcome-actions">
            <a class="btn btn-primary btn-sm" routerLink="/sermones">Explorar sermones</a>
            <a class="btn btn-secondary btn-sm" routerLink="/" fragment="eventos">Próximos eventos</a>
          </div>
        </div>
      }
    } @else {
      <div class="archive-grid">
        @for (item of items(); track item.id) {
          <article class="archive-item">
            <a
              class="archive-link-wrap"
              [routerLink]="['/envivo', item.slug]"
              [attr.aria-label]="'Ver replay: ' + item.title">
              <div class="archive-poster">
                @if (item.thumbnailUrl) {
                  <img
                    class="poster-img"
                    [src]="item.thumbnailUrl"
                    [alt]="item.title"
                    loading="lazy"
                    decoding="async" />
                } @else {
                  <div class="poster-fallback font-heading">{{ item.seriesName || 'REPLAY' }}</div>
                }
                <div class="poster-scrim" aria-hidden="true"></div>
                <span class="poster-tag font-heading">Replay</span>
              </div>

              <div class="archive-meta">
                <span class="archive-kicker">
                  {{ item.scriptureReference || item.seriesName || 'Transmisión' }}
                </span>
                <h3 class="archive-title">{{ item.title }}</h3>
                <p class="archive-byline">
                  @if (item.speakerName) {
                    <span>{{ item.speakerName }}</span>
                  }
                  @if (item.speakerName && (item.endedAtUtc || item.actualStartUtc)) {
                    <span aria-hidden="true">&middot;</span>
                  }
                  @if (item.endedAtUtc || item.actualStartUtc) {
                    <span>{{ (item.endedAtUtc || item.actualStartUtc) | date: 'dd MMM yyyy' }}</span>
                  }
                </p>
              </div>
            </a>
          </article>
        }
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
    }

    .archive-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: var(--space-5);
      flex-wrap: wrap;
      margin-bottom: clamp(2rem, 3.5vw, 2.75rem);
    }

    .archive-title-group {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .archive-heading {
      margin: 0;
    }

    .archive-search {
      position: relative;
      width: min(380px, 100%);
      display: flex;
      align-items: center;
    }

    .search-icon {
      position: absolute;
      left: 1rem;
      width: 17px;
      height: 17px;
      color: var(--text-secondary);
      pointer-events: none;
    }

    .search-input {
      width: 100%;
      min-height: 44px;
      padding: 0.6rem 1rem 0.6rem 2.75rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-canvas);
      color: var(--text-primary);
      font-family: var(--font-sans);
      font-size: 0.9rem;
      transition: border-color var(--transition-fast), background-color var(--transition-fast);
    }

    .search-input:focus {
      outline: none;
      border-color: var(--accent-primary);
      background-color: var(--surface-card);
    }

    .archive-welcome {
      background-color: var(--surface-canvas);
      border-radius: var(--radius-xl);
      padding: clamp(1.75rem, 3.5vw, 2.75rem);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-5);
      flex-wrap: wrap;
    }

    .welcome-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      max-width: 60ch;
    }

    .welcome-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--text-heading);
    }

    .welcome-text {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.65;
    }

    .welcome-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .archive-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(2rem, 3vw, 2.75rem) var(--space-6);
    }

    .archive-link-wrap {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      text-decoration: none;
      color: inherit;
      outline-offset: 6px;
      border-radius: var(--radius-xl);
    }

    .archive-poster {
      position: relative;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-sm);
      border: 1px solid color-mix(in srgb, var(--border-subtle) 65%, transparent);
      transition: box-shadow 260ms ease;
    }

    .archive-link-wrap:hover .archive-poster,
    .archive-link-wrap:focus-visible .archive-poster {
      box-shadow: var(--shadow-md);
    }

    .poster-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 25%;
      transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .archive-link-wrap:hover .poster-img {
      transform: scale(1.03);
    }

    .poster-fallback {
      position: absolute;
      inset: 0;
      color: var(--brand-white);
      display: grid;
      place-items: center;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .poster-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(var(--scrim-rgb), 0.38) 0%, transparent 44%);
      pointer-events: none;
    }

    .poster-tag {
      position: absolute;
      right: var(--space-3);
      bottom: var(--space-3);
      z-index: 1;
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--brand-white);
      text-shadow: 0 1px 6px rgba(var(--scrim-rgb), 0.85);
    }

    .archive-meta {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      padding-inline: var(--space-1);
    }

    .archive-kicker {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--accent-gold-text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .archive-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.04rem, 1.25vw, 1.2rem);
      font-weight: 700;
      line-height: 1.28;
      letter-spacing: var(--tracking-sub);
      color: var(--text-heading);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      transition: color var(--transition-fast);
    }

    .archive-link-wrap:hover .archive-title,
    .archive-link-wrap:focus-visible .archive-title {
      color: var(--accent-link);
    }

    .archive-byline {
      margin: 0;
      display: flex;
      align-items: center;
      gap: 0.35rem;
      font-size: var(--text-sm);
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    @media (max-width: 1024px) {
      .archive-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .archive-grid {
        grid-template-columns: 1fr;
        gap: var(--space-6);
      }

      .archive-poster {
        border-radius: var(--radius-lg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .archive-poster,
      .poster-img {
        transition: none;
      }

      .archive-link-wrap:hover .poster-img {
        transform: none;
      }
    }
  `]
})
export class BroadcastArchiveGridComponent {
  readonly items = input.required<readonly PublicBroadcast[]>();
  readonly searchTerm = input<string>('');
  readonly searchChanged = output<string>();

  protected onSearchInput(event: Event): void {
    this.searchChanged.emit((event.target as HTMLInputElement).value);
  }
}
