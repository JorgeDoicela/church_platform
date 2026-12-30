import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
  viewChildren
} from '@angular/core';
import { AboutHistoryContent } from '../models/about.models';

interface CurveNode {
  readonly x: number;
  readonly y: number;
}

@Component({
  selector: 'app-about-history',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="history-layout">
      <header class="public-section-header">
        <span class="public-eyebrow">{{ history().eyebrow }}</span>
        <h2 id="history-heading" class="public-heading">{{ history().heading }}</h2>
        <p class="public-subtitle">{{ history().lead }}</p>
      </header>

      <div #canvasRef class="timeline-canvas" aria-label="Línea de tiempo de nuestra historia">
        <svg
          class="timeline-svg"
          [attr.viewBox]="'0 0 ' + svgWidth() + ' ' + svgHeight()"
          preserveAspectRatio="none"
          aria-hidden="true">
          @if (pathD()) {
            <path class="spline-track" [attr.d]="pathD()" fill="none" />
            <path
              #activePath
              class="spline-active"
              [attr.d]="pathD()"
              fill="none"
              [style.stroke-dasharray]="pathLength()"
              [style.stroke-dashoffset]="dashOffset()" />
          }

          @for (node of nodes(); track $index) {
            <circle
              class="spline-node"
              [class.is-reached]="$index <= reachedIndex()"
              [attr.cx]="node.x"
              [attr.cy]="node.y"
              r="5" />
          }

          @if (tipPoint(); as tip) {
            <circle class="spline-tip-halo" [attr.cx]="tip.x" [attr.cy]="tip.y" r="8" />
            <circle class="spline-tip" [attr.cx]="tip.x" [attr.cy]="tip.y" r="3.5" />
          }
        </svg>

        <div class="mobile-rail" aria-hidden="true">
          <div class="mobile-rail-fill" [style.transform]="'scaleY(' + mobileProgress() + ')'"></div>
        </div>

        <ol class="timeline-list">
          @for (milestone of history().milestones; track milestone.id; let idx = $index) {
            <li
              #rowRef
              class="timeline-row"
              [class.is-right]="idx % 2 === 1"
              [class.is-reached]="idx <= reachedIndex()">
              <article class="milestone-card">
                @if (milestone.imageUrl) {
                  <figure class="milestone-media">
                    <img
                      [src]="milestone.imageUrl"
                      [alt]="milestone.imageAlt ?? milestone.title"
                      width="720"
                      height="450"
                      loading="lazy"
                      decoding="async" />
                  </figure>
                }

                <div class="milestone-copy">
                  <span class="milestone-period">{{ milestone.period }}</span>
                  <h3 class="milestone-title">{{ milestone.title }}</h3>
                  <p class="milestone-description">{{ milestone.description }}</p>
                </div>
              </article>
            </li>
          }
        </ol>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .history-layout {
      width: 100%;
      max-width: 1180px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      gap: clamp(3rem, 5.5vw, 4.75rem);
    }

    .timeline-canvas {
      position: relative;
      width: 100%;
    }

    .timeline-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      overflow: visible;
      z-index: 1;
    }

    .spline-track {
      stroke: var(--border-subtle);
      stroke-width: 1.5;
      stroke-linecap: round;
    }

    .spline-active {
      stroke: var(--accent-gold-text);
      stroke-width: 2;
      stroke-linecap: round;
    }

    .spline-node {
      fill: var(--surface-card);
      stroke: var(--border-strong);
      stroke-width: 1.5;
      transition: stroke 260ms ease, fill 260ms ease;
    }

    .spline-node.is-reached {
      fill: var(--accent-gold-text);
      stroke: var(--accent-gold-text);
    }

    .spline-tip-halo {
      fill: color-mix(in srgb, var(--brand-gold) 24%, transparent);
    }

    .spline-tip {
      fill: var(--accent-gold-text);
    }

    .mobile-rail {
      display: none;
    }

    .timeline-list {
      position: relative;
      z-index: 2;
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: clamp(3.25rem, 6vw, 5.25rem);
    }

    .timeline-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) clamp(76px, 9vw, 128px) minmax(0, 1fr);
      align-items: start;
    }

    .milestone-card {
      grid-column: 1;
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      opacity: 0.45;
      transform: translateY(10px);
      transition: opacity 420ms ease, transform 480ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .timeline-row.is-right .milestone-card {
      grid-column: 3;
    }

    .timeline-row.is-reached .milestone-card {
      opacity: 1;
      transform: translateY(0);
    }

    .milestone-media {
      margin: 0;
      aspect-ratio: 16 / 10;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-canvas);
      box-shadow: var(--shadow-md);
      border: 1px solid color-mix(in srgb, var(--border-subtle) 65%, transparent);
    }

    .milestone-media img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 540ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .milestone-card:hover .milestone-media img {
      transform: scale(1.03);
    }

    .milestone-copy {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      padding-inline: var(--space-1);
    }

    .milestone-period {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 700;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .milestone-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.16rem, 1.65vw, 1.44rem);
      font-weight: 700;
      line-height: 1.24;
      letter-spacing: var(--tracking-heading);
      color: var(--text-heading);
      text-wrap: balance;
    }

    .milestone-description {
      margin: 0.1rem 0 0;
      font-size: 0.95rem;
      line-height: 1.68;
      color: var(--text-secondary);
    }

    @media (max-width: 900px) {
      .timeline-svg {
        display: none;
      }

      .timeline-canvas {
        padding-left: var(--space-5);
      }

      .mobile-rail {
        display: block;
        position: absolute;
        left: 0;
        top: 0.4rem;
        bottom: 0.4rem;
        width: 2px;
        background-color: var(--border-subtle);
        border-radius: var(--radius-pill);
        overflow: hidden;
      }

      .mobile-rail-fill {
        width: 100%;
        height: 100%;
        background-color: var(--accent-gold-text);
        transform-origin: top center;
        will-change: transform;
      }

      .timeline-list {
        gap: var(--space-7);
      }

      .timeline-row {
        display: block;
      }

      .milestone-card {
        opacity: 1;
        transform: none;
      }

      .milestone-media {
        border-radius: var(--radius-lg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .milestone-card,
      .milestone-media img,
      .spline-node {
        transition: none;
      }

      .milestone-card {
        opacity: 1;
        transform: none;
      }

      .milestone-card:hover .milestone-media img {
        transform: none;
      }
    }
  `]
})
export class AboutHistoryComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly canvasRef = viewChild<ElementRef<HTMLElement>>('canvasRef');
  private readonly activePathRef = viewChild<ElementRef<SVGPathElement>>('activePath');
  private readonly rowRefs = viewChildren<ElementRef<HTMLElement>>('rowRef');

  readonly history = input.required<AboutHistoryContent>();

  protected readonly svgWidth = signal(1000);
  protected readonly svgHeight = signal(1000);
  protected readonly pathD = signal('');
  protected readonly pathLength = signal(1);
  protected readonly dashOffset = signal(1);
  protected readonly nodes = signal<readonly CurveNode[]>([]);
  protected readonly tipPoint = signal<CurveNode | null>(null);
  protected readonly reachedIndex = signal(0);
  protected readonly mobileProgress = signal(0.15);

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      const canvas = this.canvasRef()?.nativeElement;
      if (!canvas) {
        return;
      }

      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      let rafId: number | null = null;
      let cachedNodes: CurveNode[] = [];

      const buildSpline = (): void => {
        const rows = this.rowRefs();
        const rect = canvas.getBoundingClientRect();
        if (rows.length === 0 || rect.width <= 0 || rect.height <= 0) {
          return;
        }

        const width = Math.round(rect.width);
        const height = Math.round(rect.height);
        this.svgWidth.set(width);
        this.svgHeight.set(height);

        const centerX = width / 2;
        const sway = Math.min(28, width * 0.025);

        cachedNodes = rows.map((rowRef, idx) => {
          const r = rowRef.nativeElement.getBoundingClientRect();
          const y = Math.round(r.top - rect.top + Math.min(110, r.height * 0.34));
          const x = Math.round(idx % 2 === 0 ? centerX - sway : centerX + sway);
          return { x, y };
        });

        this.nodes.set(cachedNodes);

        if (cachedNodes.length > 0) {
          const segments: string[] = [`M ${cachedNodes[0].x} ${cachedNodes[0].y}`];
          for (let i = 0; i < cachedNodes.length - 1; i++) {
            const p0 = cachedNodes[i];
            const p1 = cachedNodes[i + 1];
            const midY = Math.round((p0.y + p1.y) / 2);
            segments.push(`C ${p0.x} ${midY}, ${p1.x} ${midY}, ${p1.x} ${p1.y}`);
          }
          this.pathD.set(segments.join(' '));
        }

        queueMicrotask(() => {
          const pathEl = this.activePathRef()?.nativeElement;
          if (pathEl) {
            const total = Math.max(1, pathEl.getTotalLength());
            this.pathLength.set(total);
            if (reducedMotion) {
              this.dashOffset.set(0);
              this.reachedIndex.set(cachedNodes.length - 1);
              this.tipPoint.set(cachedNodes[cachedNodes.length - 1] ?? null);
              return;
            }
          }
          updateScroll();
        });
      };

      const updateScroll = (): void => {
        rafId = null;
        const rect = canvas.getBoundingClientRect();
        const focusY = window.innerHeight * 0.54;
        const localY = focusY - rect.top;

        const mobileP = Math.min(1, Math.max(0.06, localY / Math.max(1, rect.height)));
        this.mobileProgress.set(Number(mobileP.toFixed(4)));

        if (reducedMotion || cachedNodes.length === 0) {
          return;
        }

        const firstY = cachedNodes[0].y;
        const lastY = cachedNodes[cachedNodes.length - 1].y;
        const span = Math.max(1, lastY - firstY);
        const progress = Math.min(1, Math.max(0, (localY - firstY) / span));

        const total = this.pathLength();
        const drawn = total * progress;
        this.dashOffset.set(Math.max(0, total - drawn));

        const pathEl = this.activePathRef()?.nativeElement;
        if (pathEl && total > 1) {
          const pt = pathEl.getPointAtLength(drawn);
          this.tipPoint.set({ x: pt.x, y: pt.y });

          let reached = 0;
          for (let i = 0; i < cachedNodes.length; i++) {
            if (pt.y >= cachedNodes[i].y - 28) {
              reached = i;
            }
          }
          this.reachedIndex.set(reached);
        }
      };

      const scheduleScroll = (): void => {
        if (rafId === null) {
          rafId = window.requestAnimationFrame(updateScroll);
        }
      };

      buildSpline();

      const resizeObserver =
        typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => buildSpline()) : null;
      resizeObserver?.observe(canvas);

      window.addEventListener('scroll', scheduleScroll, { passive: true });
      window.addEventListener('resize', buildSpline, { passive: true });

      this.destroyRef.onDestroy(() => {
        resizeObserver?.disconnect();
        window.removeEventListener('scroll', scheduleScroll);
        window.removeEventListener('resize', buildSpline);
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
        }
      });
    });
  }
}
