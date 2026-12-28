import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  viewChild
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { SermonItem } from '../models/landing.models';

@Component({
  selector: 'app-recent-sermons-grid',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sermons-rail" role="region" aria-roledescription="carrusel" aria-label="Sermones recientes">
      <div class="rail-toolbar">
        <a routerLink="/sermones" class="rail-all-link font-heading">
          <span>Explorar biblioteca completa</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </a>

        @if (hasOverflow()) {
          <div class="rail-controls" aria-label="Controles de la pasarela">
            <button
              type="button"
              class="rail-nav-btn"
              [disabled]="!canScrollPrev()"
              aria-label="Ver sermones anteriores"
              (click)="scrollByStep(-1)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              class="rail-nav-btn"
              [disabled]="!canScrollNext()"
              aria-label="Ver más sermones"
              (click)="scrollByStep(1)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        }
      </div>

      <div
        class="rail-stage"
        [class.has-prev]="canScrollPrev()"
        [class.has-next]="canScrollNext()">
        <div
          #track
          class="rail-track"
          [class.is-dragging]="isDragging()"
          (scroll)="updateScrollState()"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="onPointerUp($event)">
          @for (sermon of sermons(); track sermon.id) {
            <a
              class="sermon-slide"
              [routerLink]="sermon.slug ? ['/sermones', sermon.slug] : ['/sermones']"
              (click)="onCardClick($event)"
              draggable="false">
              <div class="slide-poster">
                <img
                  class="slide-image"
                  [src]="sermon.imageUrl"
                  [alt]="sermon.imageAlt"
                  [style.object-position]="sermon.imagePosition ?? 'center 25%'"
                  loading="lazy"
                  decoding="async"
                  draggable="false" />
                <div class="slide-scrim" aria-hidden="true"></div>
                @if (sermon.durationLabel) {
                  <span class="slide-duration">{{ sermon.durationLabel }}</span>
                }
              </div>

              <div class="slide-meta">
                <span class="slide-ref">{{ sermon.scriptureRef }}</span>
                <h3 class="slide-title">{{ sermon.title }}</h3>
                <p class="slide-byline">{{ sermon.preacher }} &middot; {{ sermon.dateLabel }}</p>
              </div>
            </a>
          }
        </div>
      </div>

      @if (hasOverflow()) {
        <div class="rail-progress" aria-hidden="true">
          <div class="rail-progress-bar" [style.width.%]="scrollProgress()"></div>
        </div>
      }
    </div>
  `,
  styles: [`
    .sermons-rail {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .rail-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
    }

    .rail-all-link {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--accent-link);
      text-decoration: none;
      transition: color var(--transition-fast);
    }

    .rail-all-link svg {
      width: 15px;
      height: 15px;
      transition: transform var(--transition-fast);
    }

    .rail-all-link:hover {
      color: var(--accent-link-hover);
    }

    .rail-all-link:hover svg {
      transform: translateX(3px);
    }

    .rail-controls {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
    }

    .rail-nav-btn {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-card);
      color: var(--text-primary);
      display: grid;
      place-items: center;
      cursor: pointer;
      box-shadow: var(--shadow-sm);
      transition: background-color var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast), transform var(--transition-fast), opacity var(--transition-fast);
    }

    .rail-nav-btn svg {
      width: 18px;
      height: 18px;
    }

    .rail-nav-btn:hover:not(:disabled) {
      background-color: var(--accent-primary);
      border-color: var(--accent-primary);
      color: var(--accent-on-primary);
      transform: scale(1.04);
    }

    .rail-nav-btn:disabled {
      opacity: 0.36;
      cursor: default;
      box-shadow: none;
    }

    .rail-stage {
      position: relative;
      margin-inline: calc(var(--space-1) * -1);
    }

    .rail-stage::before,
    .rail-stage::after {
      content: '';
      position: absolute;
      top: 0;
      bottom: var(--space-4);
      width: 48px;
      z-index: 2;
      pointer-events: none;
      opacity: 0;
      transition: opacity 220ms ease;
    }

    .rail-stage::before {
      left: 0;
      background: linear-gradient(to right, var(--surface-card), transparent);
    }

    .rail-stage::after {
      right: 0;
      background: linear-gradient(to left, var(--surface-card), transparent);
    }

    .rail-stage.has-prev::before,
    .rail-stage.has-next::after {
      opacity: 1;
    }

    .rail-track {
      display: flex;
      gap: var(--space-6);
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scroll-behavior: smooth;
      padding: var(--space-2) var(--space-1) var(--space-4);
      scrollbar-width: none;
      cursor: grab;
      -webkit-overflow-scrolling: touch;
    }

    .rail-track::-webkit-scrollbar {
      display: none;
    }

    .rail-track.is-dragging {
      scroll-snap-type: none;
      scroll-behavior: auto;
      cursor: grabbing;
      user-select: none;
    }

    .sermon-slide {
      flex: 0 0 clamp(340px, 34vw, 520px);
      scroll-snap-align: start;
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      text-decoration: none;
      color: inherit;
      outline-offset: 6px;
      border-radius: var(--radius-xl);
    }

    .slide-poster {
      position: relative;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-sm);
      border: 1px solid color-mix(in srgb, var(--border-subtle) 65%, transparent);
      transition: box-shadow 260ms ease;
    }

    .sermon-slide:hover .slide-poster,
    .sermon-slide:focus-visible .slide-poster {
      box-shadow: var(--shadow-md);
    }

    .slide-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .slide-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.36) 0%,
        transparent 42%
      );
      opacity: 0.72;
      transition: opacity 260ms ease;
      pointer-events: none;
    }

    .sermon-slide:hover .slide-scrim {
      opacity: 0.45;
    }

    .slide-duration {
      position: absolute;
      right: var(--space-3);
      bottom: var(--space-3);
      z-index: 1;
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--brand-white);
      text-shadow: 0 1px 6px rgba(var(--scrim-rgb), 0.85);
    }

    .slide-meta {
      display: flex;
      flex-direction: column;
      gap: 0.28rem;
      padding-inline: var(--space-1);
    }

    .slide-ref {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--accent-gold-text);
    }

    .slide-title {
      margin: 0;
      font-size: clamp(1.1rem, 1.35vw, 1.28rem);
      font-weight: 700;
      line-height: 1.26;
      letter-spacing: var(--tracking-sub);
      color: var(--text-heading);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      transition: color var(--transition-fast);
    }

    .sermon-slide:hover .slide-title,
    .sermon-slide:focus-visible .slide-title {
      color: var(--accent-link);
    }

    .slide-byline {
      margin: 0;
      font-size: var(--text-sm);
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .rail-progress {
      height: 3px;
      width: min(220px, 46%);
      margin-inline: auto;
      border-radius: var(--radius-pill);
      background-color: var(--border-subtle);
      overflow: hidden;
    }

    .rail-progress-bar {
      height: 100%;
      min-width: 18%;
      border-radius: var(--radius-pill);
      background-color: var(--accent-primary);
      transition: width 180ms ease-out;
    }

    @media (max-width: 900px) {
      .sermon-slide {
        flex: 0 0 clamp(300px, 54vw, 420px);
      }

      .rail-track {
        gap: var(--space-4);
      }
    }

    @media (max-width: 640px) {
      .rail-stage::before,
      .rail-stage::after {
        display: none;
      }

      .rail-controls {
        display: none;
      }

      .sermon-slide {
        flex: 0 0 82%;
      }

      .slide-poster {
        border-radius: var(--radius-lg);
      }

      .slide-title {
        font-size: 0.98rem;
      }

      .slide-byline {
        font-size: 0.78rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .rail-track {
        scroll-behavior: auto;
      }

      .slide-poster,
      .rail-nav-btn,
      .rail-progress-bar {
        transition: none;
      }
    }
  `]
})
export class RecentSermonsGridComponent implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly trackRef = viewChild<ElementRef<HTMLElement>>('track');

  readonly sermons = input.required<readonly SermonItem[]>();

  protected readonly hasOverflow = signal(false);
  protected readonly canScrollPrev = signal(false);
  protected readonly canScrollNext = signal(false);
  protected readonly scrollProgress = signal(22);
  protected readonly isDragging = signal(false);

  private dragStartX = 0;
  private dragStartScrollLeft = 0;
  private didDrag = false;
  private activePointerId: number | null = null;

  constructor() {
    effect(() => {
      this.sermons();
      queueMicrotask(() => this.updateScrollState());
    });
  }

  ngAfterViewInit(): void {
    this.updateScrollState();
    const el = this.trackRef()?.nativeElement;
    if (!el || typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(() => this.updateScrollState());
    observer.observe(el);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  protected scrollByStep(direction: -1 | 1): void {
    const el = this.trackRef()?.nativeElement;
    if (!el) {
      return;
    }

    const firstCard = el.querySelector<HTMLElement>('.sermon-slide');
    const step = firstCard ? firstCard.offsetWidth + 24 : Math.round(el.clientWidth * 0.8);
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  protected updateScrollState(): void {
    const el = this.trackRef()?.nativeElement;
    if (!el) {
      return;
    }

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const hasMore = maxScroll > 8;
    this.hasOverflow.set(hasMore);
    this.canScrollPrev.set(el.scrollLeft > 8);
    this.canScrollNext.set(hasMore && el.scrollLeft < maxScroll - 8);

    if (!hasMore) {
      this.scrollProgress.set(100);
      return;
    }

    const ratio = el.scrollLeft / maxScroll;
    this.scrollProgress.set(Math.round(18 + ratio * 82));
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || event.button !== 0) {
      return;
    }

    const el = this.trackRef()?.nativeElement;
    if (!el) {
      return;
    }

    this.activePointerId = event.pointerId;
    this.dragStartX = event.clientX;
    this.dragStartScrollLeft = el.scrollLeft;
    this.didDrag = false;
    this.isDragging.set(true);
    el.setPointerCapture(event.pointerId);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.isDragging() || this.activePointerId !== event.pointerId) {
      return;
    }

    const el = this.trackRef()?.nativeElement;
    if (!el) {
      return;
    }

    const deltaX = event.clientX - this.dragStartX;
    if (Math.abs(deltaX) > 6) {
      this.didDrag = true;
    }
    el.scrollLeft = this.dragStartScrollLeft - deltaX;
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }

    const el = this.trackRef()?.nativeElement;
    if (el && el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }

    this.activePointerId = null;
    this.isDragging.set(false);
    this.updateScrollState();
  }

  protected onCardClick(event: MouseEvent): void {
    if (this.didDrag) {
      event.preventDefault();
      event.stopPropagation();
      this.didDrag = false;
    }
  }
}
