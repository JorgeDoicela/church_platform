import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  effect,
  inject,
  input,
  signal,
  viewChildren
} from '@angular/core';
import { MinistryGalleryImage, MinistryHighlight } from '../models/about.models';
import {
  AboutMinistryAlbumModalComponent,
  AlbumViewMode
} from './about-ministry-album-modal.component';

interface OpenAlbumState {
  readonly ministryName: string;
  readonly scheduleHint: string;
  readonly images: readonly MinistryGalleryImage[];
  readonly initialIndex: number;
  readonly initialViewMode: AlbumViewMode;
}

@Component({
  selector: 'app-about-ministries',
  standalone: true,
  imports: [AboutMinistryAlbumModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ministries-showcase">
      @for (ministry of ministries(); track ministry.id; let idx = $index) {
        @let photos = getPhotos(ministry);
        @let extraCount = photos.length > 3 ? photos.length - 3 : 0;
        <article
          #ministryRow
          class="ministry-item"
          [attr.data-ministry-id]="ministry.id"
          [class.is-reversed]="idx % 2 === 1"
          [class.is-visible]="isVisible(ministry.id)">
          @if (photos.length > 0) {
            <div
              class="ministry-collage"
              [class.collage-1]="photos.length === 1"
              [class.collage-2]="photos.length === 2"
              [class.collage-3]="photos.length >= 3">
              @for (photo of photos.slice(0, 3); track photo.imageUrl + '-' + $index; let pIdx = $index) {
                <button
                  type="button"
                  class="collage-tile"
                  [class.tile-main]="pIdx === 0"
                  [attr.aria-label]="
                    photos.length > 1
                      ? 'Abrir álbum de ' + ministry.name + ' (foto ' + (pIdx + 1) + ' de ' + photos.length + ')'
                      : 'Ampliar fotografía de ' + ministry.name
                  "
                  (click)="openAlbum(ministry, photos, pIdx, pIdx === 2 && extraCount > 0 ? 'grid' : 'detail')">
                  <img
                    class="ministry-image"
                    [src]="photo.imageUrl"
                    [alt]="photo.imageAlt || ministry.name"
                    [style.object-position]="photo.imagePosition || 'center center'"
                    loading="lazy"
                    decoding="async" />

                  @if (pIdx === 2 && extraCount > 0) {
                    <span class="collage-more font-heading" aria-hidden="true">
                      +{{ extraCount }} fotos
                    </span>
                  }
                </button>
              }
            </div>
          }

          <div class="ministry-copy">
            <span class="ministry-schedule">{{ ministry.scheduleHint }}</span>
            <h3 class="ministry-name">{{ ministry.name }}</h3>
            <p class="ministry-description">{{ ministry.description }}</p>

            @if (photos.length > 1) {
              <button
                type="button"
                class="album-trigger font-heading"
                (click)="openAlbum(ministry, photos, 0, 'grid')">
                <span>Ver álbum</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
            }
          </div>
        </article>
      }
    </div>

    @if (openAlbumState(); as album) {
      <app-about-ministry-album-modal
        [ministryName]="album.ministryName"
        [scheduleHint]="album.scheduleHint"
        [images]="album.images"
        [initialIndex]="album.initialIndex"
        [initialViewMode]="album.initialViewMode"
        (closed)="closeAlbum()" />
    }
  `,
  styles: [`
    :host {
      display: block;
      overflow-x: clip;
    }

    .ministries-showcase {
      width: 100%;
      max-width: 1180px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      gap: clamp(3.5rem, 6.5vw, 5.75rem);
    }

    .ministry-item {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
      grid-template-areas: 'media copy';
      align-items: center;
      gap: clamp(2rem, 5vw, 4.5rem);
    }

    .ministry-item.is-reversed {
      grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
      grid-template-areas: 'copy media';
    }

    .ministry-collage {
      grid-area: media;
      display: grid;
      gap: 8px;
      aspect-ratio: 16 / 10;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-canvas);
      box-shadow: var(--shadow-md);
      border: 1px solid color-mix(in srgb, var(--border-subtle) 65%, transparent);
      opacity: 0;
      transform: translate3d(0, 22px, 0) scale(0.985);
      will-change: transform, opacity;
      transition:
        opacity 720ms cubic-bezier(0.16, 1, 0.3, 1),
        transform 720ms cubic-bezier(0.16, 1, 0.3, 1),
        box-shadow 300ms ease;
    }

    .ministry-item.is-visible .ministry-collage {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
    }

    .ministry-item:hover .ministry-collage {
      box-shadow: 0 22px 44px -18px rgba(7, 26, 63, 0.22);
    }

    .ministry-collage.collage-1 {
      grid-template-columns: 1fr;
    }

    .ministry-collage.collage-2 {
      grid-template-columns: 1.35fr 1fr;
    }

    .ministry-collage.collage-3 {
      grid-template-columns: 1.5fr 1fr;
      grid-template-rows: repeat(2, minmax(0, 1fr));
    }

    .ministry-collage.collage-3 .tile-main {
      grid-row: 1 / -1;
    }

    .collage-tile {
      position: relative;
      display: block;
      width: 100%;
      height: 100%;
      padding: 0;
      border: 0;
      overflow: hidden;
      background-color: var(--surface-sidebar);
      cursor: pointer;
    }

    .ministry-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .collage-more {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      background-color: rgba(4, 16, 41, 0.56);
      color: var(--brand-white);
      font-size: clamp(0.95rem, 1.35vw, 1.15rem);
      font-weight: 700;
      letter-spacing: 0.02em;
      transition: background-color var(--transition-fast);
    }

    .collage-tile:hover .collage-more {
      background-color: rgba(4, 16, 41, 0.42);
    }

    .ministry-copy {
      grid-area: copy;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
      max-width: 48ch;
      opacity: 0;
      transform: translate3d(0, 16px, 0);
      will-change: transform, opacity;
      transition:
        opacity 680ms cubic-bezier(0.16, 1, 0.3, 1) 90ms,
        transform 680ms cubic-bezier(0.16, 1, 0.3, 1) 90ms;
    }

    .ministry-item.is-visible .ministry-copy {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }

    .ministry-item.is-reversed .ministry-copy {
      justify-self: end;
    }

    .ministry-schedule {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 700;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .ministry-name {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.45rem, 2.25vw, 1.95rem);
      font-weight: 700;
      line-height: 1.18;
      letter-spacing: var(--tracking-display);
      color: var(--text-heading);
      text-wrap: balance;
    }

    .ministry-description {
      margin: 0;
      font-size: clamp(0.95rem, 1.15vw, 1.04rem);
      line-height: 1.72;
      color: var(--text-secondary);
    }

    .album-trigger {
      margin-top: var(--space-1);
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--accent-primary);
      font-size: 0.85rem;
      font-weight: 700;
      cursor: pointer;
      transition: opacity var(--transition-fast), transform var(--transition-fast);
    }

    .album-trigger svg {
      width: 16px;
      height: 16px;
      transition: transform var(--transition-fast);
    }

    .album-trigger:hover svg {
      transform: translateX(3px);
    }

    @media (max-width: 860px) {
      .ministries-showcase {
        gap: clamp(2.5rem, 7vw, 3.5rem);
      }

      .ministry-item,
      .ministry-item.is-reversed {
        grid-template-columns: 1fr;
        grid-template-areas:
          'media'
          'copy';
        gap: var(--space-4);
      }

      .ministry-item.is-reversed .ministry-copy {
        justify-self: stretch;
      }

      .ministry-copy {
        max-width: none;
        padding-inline: var(--space-1);
      }

      .ministry-collage {
        border-radius: var(--radius-lg);
        gap: 6px;
      }

      .ministry-name {
        font-size: 1.32rem;
      }

      .ministry-description {
        font-size: 0.94rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .ministry-collage,
      .ministry-copy {
        opacity: 1;
        transform: none;
        transition: none;
      }
    }
  `]
})
export class AboutMinistriesComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly rowElements = viewChildren<ElementRef<HTMLElement>>('ministryRow');

  readonly ministries = input.required<readonly MinistryHighlight[]>();

  private readonly visibleIds = signal<ReadonlySet<string>>(new Set());
  protected readonly openAlbumState = signal<OpenAlbumState | null>(null);

  constructor() {
    effect((onCleanup) => {
      const items = this.ministries();
      const rows = this.rowElements();

      if (items.length === 0 || rows.length === 0) {
        return;
      }

      const canObserve =
        isPlatformBrowser(this.platformId) &&
        typeof IntersectionObserver !== 'undefined' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!canObserve) {
        this.visibleIds.set(new Set(items.map((item) => item.id)));
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          const newlyVisible: string[] = [];

          for (const entry of entries) {
            if (!entry.isIntersecting) {
              continue;
            }
            const id = (entry.target as HTMLElement).dataset['ministryId'];
            if (id) {
              newlyVisible.push(id);
            }
            observer.unobserve(entry.target);
          }

          if (newlyVisible.length > 0) {
            this.visibleIds.update((current) => {
              const next = new Set(current);
              for (const id of newlyVisible) {
                next.add(id);
              }
              return next;
            });
          }
        },
        {
          threshold: 0.12,
          rootMargin: '0px 0px -4% 0px'
        }
      );

      for (const rowRef of rows) {
        observer.observe(rowRef.nativeElement);
      }

      onCleanup(() => observer.disconnect());
    });
  }

  protected getPhotos(ministry: MinistryHighlight): readonly MinistryGalleryImage[] {
    if (ministry.galleryImages && ministry.galleryImages.length > 0) {
      return ministry.galleryImages;
    }

    if (ministry.imageUrl) {
      return [
        {
          imageUrl: ministry.imageUrl,
          imageAlt: ministry.imageAlt ?? ministry.name,
          imagePosition: ministry.imagePosition ?? 'center center'
        }
      ];
    }

    return [];
  }

  protected openAlbum(
    ministry: MinistryHighlight,
    images: readonly MinistryGalleryImage[],
    initialIndex: number,
    initialViewMode: AlbumViewMode
  ): void {
    this.openAlbumState.set({
      ministryName: ministry.name,
      scheduleHint: ministry.scheduleHint,
      images,
      initialIndex,
      initialViewMode
    });
  }

  protected closeAlbum(): void {
    this.openAlbumState.set(null);
  }

  protected isVisible(id: string): boolean {
    return this.visibleIds().has(id);
  }
}
