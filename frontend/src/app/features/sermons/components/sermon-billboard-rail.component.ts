import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { PublicSermonSummary } from '../models/sermons.models';
import { DEFAULT_SERMON_COVER } from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-billboard-rail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rail" aria-label="Selección de sermones destacados">
      <div class="rail-header">
        <span class="rail-label">Destacados · {{ activeIndex() + 1 }} / {{ slides().length }}</span>
        <div class="rail-nav">
          <button
            type="button"
            class="rail-arrow"
            [attr.aria-label]="userPaused() ? 'Reanudar cambio automático' : 'Pausar cambio automático'"
            [attr.aria-pressed]="userPaused()"
            (click)="pauseToggled.emit()">
            @if (userPaused()) {
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5-11-6.5Z" />
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            }
          </button>
          <button type="button" class="rail-arrow" aria-label="Sermón anterior" (click)="stepped.emit(-1)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <button type="button" class="rail-arrow" aria-label="Siguiente sermón" (click)="stepped.emit(1)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      <div class="rail-thumbs" role="tablist" aria-label="Cambiar sermón destacado">
        @for (item of slides(); track item.id; let idx = $index) {
          <button
            type="button"
            role="tab"
            class="rail-thumb"
            [class.is-active]="idx === activeIndex()"
            [attr.aria-selected]="idx === activeIndex()"
            [attr.aria-label]="'Ver: ' + item.title"
            [attr.title]="item.title"
            (click)="selected.emit(idx)">
            <img
              class="thumb-img"
              [src]="item.thumbnailUrl || defaultCover"
              [alt]="item.title"
              loading="lazy"
              decoding="async" />
            @if (idx === activeIndex()) {
              <span
                class="thumb-bar"
                [style.transform]="'scaleX(' + progress() + ')'"
                aria-hidden="true"></span>
            }
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; }
    .rail { display: flex; flex-direction: column; gap: var(--space-3); }
    .rail-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
    .rail-label { font: 700 .68rem/1 var(--font-heading); letter-spacing: .14em; text-transform: uppercase; color: var(--text-secondary); }
    .rail-nav { display: flex; gap: var(--space-2); }
    .rail-arrow {
      width: 34px; height: 34px; border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle); background: var(--surface-card);
      color: var(--text-heading);
      display: grid; place-items: center; cursor: pointer; transition: var(--transition-fast);
    }
    .rail-arrow:hover { border-color: var(--accent-primary); background: var(--accent-primary); color: var(--accent-on-primary); }
    .rail-arrow svg { width: 14px; height: 14px; }
    .rail-thumbs { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: var(--space-3); }
    .rail-thumb {
      position: relative; aspect-ratio: 16 / 9; border-radius: var(--radius-md); overflow: hidden;
      border: 2px solid transparent; background: var(--surface-card); padding: 0;
      cursor: pointer; opacity: .68;
      transition: opacity var(--transition-fast), border-color var(--transition-fast);
    }
    .rail-thumb:hover { opacity: 1; }
    .rail-thumb.is-active { opacity: 1; border-color: var(--accent-primary); box-shadow: var(--shadow-sm); }
    .thumb-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .thumb-bar { position: absolute; inset: auto 0 0; height: 3px; background: var(--brand-gold); transform-origin: left center; will-change: transform; }
    @media (max-width: 640px) { .rail-thumbs { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (prefers-reduced-motion: reduce) { .rail-thumb { transition: none; } }
  `]
})
export class SermonBillboardRailComponent {
  readonly slides = input.required<readonly PublicSermonSummary[]>();
  readonly activeIndex = input.required<number>();
  readonly progress = input(0);
  readonly userPaused = input(false);

  readonly selected = output<number>();
  readonly stepped = output<number>();
  readonly pauseToggled = output<void>();

  protected readonly defaultCover = DEFAULT_SERMON_COVER;
}
