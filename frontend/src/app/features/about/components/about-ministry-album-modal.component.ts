import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { MinistryGalleryImage } from '../models/about.models';

export type AlbumViewMode = 'detail' | 'grid';

@Component({
  selector: 'app-about-ministry-album-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closed.emit()',
    '(document:keydown.arrowLeft)': 'onArrowKey(-1)',
    '(document:keydown.arrowRight)': 'onArrowKey(1)'
  },
  template: `
    <div
      class="lightbox"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ministry-album-title"
      (click)="onBackdropClick($event)">
      <header class="lightbox-bar" (click)="$event.stopPropagation()">
        <div class="lightbox-heading">
          <span class="lightbox-eyebrow font-heading">{{ scheduleHint() }}</span>
          <h3 id="ministry-album-title" class="lightbox-title">{{ ministryName() }}</h3>
        </div>

        <div class="lightbox-actions">
          @if (images().length > 1) {
            <div class="lightbox-view-switch" role="group" aria-label="Modo de visualización">
              <button
                type="button"
                class="lightbox-icon-btn"
                [class.is-active]="viewMode() === 'detail'"
                [attr.aria-pressed]="viewMode() === 'detail'"
                aria-label="Vista ampliada"
                title="Vista ampliada"
                (click)="viewMode.set('detail')">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                </svg>
              </button>

              <button
                type="button"
                class="lightbox-icon-btn"
                [class.is-active]="viewMode() === 'grid'"
                [attr.aria-pressed]="viewMode() === 'grid'"
                [attr.aria-label]="'Ver todas (' + images().length + ')'"
                [title]="'Ver todas (' + images().length + ')'"
                (click)="viewMode.set('grid')">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                </svg>
              </button>
            </div>
          }

          <button
            type="button"
            class="lightbox-icon-btn"
            aria-label="Cerrar galería"
            title="Cerrar"
            (click)="closed.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </header>

      @if (viewMode() === 'grid') {
        <div class="lightbox-grid-scroll">
          <div class="lightbox-grid" [class.is-two]="images().length === 2">
            @for (img of images(); track img.imageUrl + '-grid-' + $index; let idx = $index) {
              <button
                type="button"
                class="lightbox-tile"
                [attr.aria-label]="'Ampliar foto ' + (idx + 1) + ' de ' + ministryName()"
                (click)="selectAndZoom(idx); $event.stopPropagation()">
                <img
                  [src]="img.imageUrl"
                  [alt]="img.imageAlt || ministryName()"
                  [style.object-position]="img.imagePosition || 'center center'"
                  loading="lazy"
                  decoding="async" />
              </button>
            }
          </div>
        </div>
      } @else {
        <div
          class="lightbox-stage"
          (touchstart)="onTouchStart($event)"
          (touchend)="onTouchEnd($event)">
          @if (images().length > 1) {
            <button
              type="button"
              class="lightbox-nav lightbox-nav-prev"
              aria-label="Foto anterior"
              (click)="step(-1); $event.stopPropagation()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          }

          @if (activeImage(); as current) {
            <figure class="lightbox-figure" (click)="$event.stopPropagation()">
              <img
                class="lightbox-img"
                [src]="current.imageUrl"
                [alt]="current.imageAlt || ministryName()"
                decoding="async" />

              <figcaption class="lightbox-caption">
                <span class="lightbox-caption-text">{{ current.imageAlt || ministryName() }}</span>
                @if (images().length > 1) {
                  <span class="album-counter font-heading">
                    {{ activeIndex() + 1 }} / {{ images().length }}
                  </span>
                }
              </figcaption>
            </figure>
          }

          @if (images().length > 1) {
            <button
              type="button"
              class="lightbox-nav lightbox-nav-next"
              aria-label="Siguiente foto"
              (click)="step(1); $event.stopPropagation()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .lightbox {
      position: fixed;
      inset: 0;
      z-index: 1250;
      display: flex;
      flex-direction: column;
      background-color: color-mix(in srgb, var(--surface-canvas) 95%, transparent);
      backdrop-filter: blur(18px);
      color: var(--text-primary);
      animation: lightbox-fade 220ms ease-out;
    }

    @keyframes lightbox-fade {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    .lightbox-bar {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: var(--space-4);
      padding: clamp(1rem, 2.2vw, 1.5rem) clamp(1.25rem, 3.2vw, 2.5rem);
      flex-shrink: 0;
    }

    .lightbox-heading {
      grid-column: 2;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 2px;
      min-width: 0;
    }

    .lightbox-eyebrow {
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .lightbox-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.05rem, 1.8vw, 1.3rem);
      font-weight: 700;
      line-height: 1.2;
      color: var(--text-heading);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .lightbox-actions {
      grid-column: 3;
      justify-self: end;
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-shrink: 0;
    }

    .lightbox-view-switch {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-right: var(--space-1);
    }

    .lightbox-icon-btn {
      width: 38px;
      height: 38px;
      border: 0;
      border-radius: var(--radius-pill);
      background: transparent;
      color: var(--text-secondary);
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: color var(--transition-fast), background-color var(--transition-fast);
    }

    .lightbox-icon-btn:hover {
      color: var(--text-heading);
      background-color: var(--surface-elevated);
    }

    .lightbox-icon-btn.is-active {
      color: var(--accent-primary);
      background-color: var(--surface-elevated);
    }

    .lightbox-icon-btn svg {
      width: 20px;
      height: 20px;
    }

    .lightbox-stage {
      position: relative;
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 clamp(1.25rem, 7vw, 6rem) clamp(1.5rem, 3.5vw, 2.5rem);
    }

    .lightbox-figure {
      margin: 0;
      max-width: min(1140px, 100%);
      max-height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
    }

    .lightbox-img {
      max-width: 100%;
      max-height: min(74svh, 760px);
      width: auto;
      height: auto;
      border-radius: var(--radius-lg);
      object-fit: contain;
      display: block;
      box-shadow: var(--shadow-md);
    }

    .lightbox-caption {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      text-align: center;
    }

    .lightbox-caption-text {
      font-size: 0.9rem;
      color: var(--text-secondary);
      line-height: 1.5;
    }

    .album-counter {
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--accent-primary);
    }

    .lightbox-nav {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 48px;
      height: 48px;
      border: 0;
      border-radius: var(--radius-pill);
      background: transparent;
      color: var(--text-secondary);
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: color var(--transition-fast), background-color var(--transition-fast), transform var(--transition-fast);
    }

    .lightbox-nav:hover {
      color: var(--text-heading);
      background-color: var(--surface-elevated);
      transform: translateY(-50%) scale(1.06);
    }

    .lightbox-nav svg {
      width: 26px;
      height: 26px;
    }

    .lightbox-nav-prev {
      left: clamp(0.5rem, 2vw, 1.75rem);
    }

    .lightbox-nav-next {
      right: clamp(0.5rem, 2vw, 1.75rem);
    }

    .lightbox-grid-scroll {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      overflow-y: auto;
      padding: var(--space-4) clamp(1.25rem, 4vw, 3.5rem) clamp(2rem, 4vw, 3.5rem);
    }

    .lightbox-grid {
      width: 100%;
      max-width: 1220px;
      margin: auto;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(0.75rem, 1.8vw, 1.35rem);
    }

    .lightbox-grid.is-two {
      max-width: 960px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .lightbox-tile {
      position: relative;
      aspect-ratio: 16 / 10;
      border-radius: var(--radius-lg);
      overflow: hidden;
      padding: 0;
      border: 0;
      background-color: var(--surface-card);
      box-shadow: var(--shadow-sm);
      cursor: pointer;
    }

    .lightbox-tile img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    @media (max-width: 820px) {
      .lightbox-grid,
      .lightbox-grid.is-two {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .lightbox-stage {
        padding: 0 var(--space-4) var(--space-6);
      }

      .lightbox-nav {
        width: 40px;
        height: 40px;
        background-color: color-mix(in srgb, var(--surface-card) 86%, transparent);
        box-shadow: var(--shadow-sm);
      }
    }

    @media (max-width: 640px) {
      .lightbox-bar {
        grid-template-columns: minmax(0, 1fr) auto;
      }

      .lightbox-heading {
        grid-column: 1;
        align-items: flex-start;
        text-align: left;
      }

      .lightbox-actions {
        grid-column: 2;
      }
    }

    @media (max-width: 540px) {
      .lightbox-grid,
      .lightbox-grid.is-two {
        grid-template-columns: 1fr;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .lightbox,
      .lightbox-tile img {
        animation: none;
        transition: none;
      }
    }
  `]
})
export class AboutMinistryAlbumModalComponent {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  readonly ministryName = input.required<string>();
  readonly scheduleHint = input.required<string>();
  readonly images = input.required<readonly MinistryGalleryImage[]>();
  readonly initialIndex = input(0);
  readonly initialViewMode = input<AlbumViewMode>('detail');

  readonly closed = output<void>();

  protected readonly activeIndex = signal(0);
  protected readonly viewMode = signal<AlbumViewMode>('detail');

  private touchStartX: number | null = null;

  protected readonly activeImage = computed<MinistryGalleryImage | null>(() => {
    const list = this.images();
    if (list.length === 0) {
      return null;
    }
    const idx = Math.min(Math.max(0, this.activeIndex()), list.length - 1);
    return list[idx] ?? null;
  });

  constructor() {
    effect(() => {
      const total = this.images().length;
      const start = this.initialIndex();
      this.activeIndex.set(total > 0 ? Math.min(Math.max(0, start), total - 1) : 0);
      this.viewMode.set(this.initialViewMode());
    });

    if (this.document?.body) {
      this.document.body.style.overflow = 'hidden';
    }

    this.destroyRef.onDestroy(() => {
      if (this.document?.body) {
        this.document.body.style.overflow = '';
      }
    });
  }

  protected onBackdropClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (
      target?.classList.contains('lightbox') ||
      target?.classList.contains('lightbox-stage') ||
      target?.classList.contains('lightbox-grid-scroll') ||
      target?.classList.contains('lightbox-grid')
    ) {
      this.closed.emit();
    }
  }

  protected toggleViewMode(): void {
    this.viewMode.update((mode) => (mode === 'grid' ? 'detail' : 'grid'));
  }

  protected selectAndZoom(index: number): void {
    this.activeIndex.set(index);
    this.viewMode.set('detail');
  }

  protected step(delta: number): void {
    const total = this.images().length;
    if (total <= 1) {
      return;
    }
    this.activeIndex.update((idx) => (idx + delta + total) % total);
  }

  protected onArrowKey(delta: number): void {
    if (this.viewMode() === 'detail') {
      this.step(delta);
    }
  }

  protected onTouchStart(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    this.touchStartX = touch ? touch.clientX : null;
  }

  protected onTouchEnd(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    if (this.touchStartX === null || !touch) {
      return;
    }
    const deltaX = touch.clientX - this.touchStartX;
    this.touchStartX = null;
    if (Math.abs(deltaX) >= 36) {
      this.step(deltaX < 0 ? 1 : -1);
    }
  }
}
