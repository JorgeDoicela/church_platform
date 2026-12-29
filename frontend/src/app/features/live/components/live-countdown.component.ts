import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { PublicBroadcast } from '../models/live.models';

const FALLBACK_LIVE_COVER = '/images/landing/community/03-auditorio-adoracion-amplio.webp';

@Component({
  selector: 'app-live-countdown',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="premiere-section public-section-white" aria-labelledby="countdown-broadcast-title">
      <div class="public-container premiere-grid">
        <div class="premiere-main">
          <div class="premiere-kicker font-heading">
            <span class="kicker-tag">Próxima transmisión</span>
            @if (broadcast().seriesName) {
              <span class="kicker-dot" aria-hidden="true">&middot;</span>
              <span class="kicker-series">{{ broadcast().seriesName }}</span>
            }
          </div>

          <h1 id="countdown-broadcast-title" class="premiere-title">{{ broadcast().title }}</h1>

          <p class="premiere-meta">
            @if (broadcast().speakerName) {
              <strong class="meta-strong">{{ broadcast().speakerName }}</strong>
            }
            @if (broadcast().scriptureReference) {
              <span aria-hidden="true">&middot;</span>
              <span>{{ broadcast().scriptureReference }}</span>
            }
            @if (broadcast().scheduledStartUtc) {
              <span aria-hidden="true">&middot;</span>
              <span>{{ broadcast().scheduledStartUtc | date: "EEEE d 'de' MMMM, h:mm a" }}</span>
            }
          </p>

          <div class="countdown-grid" aria-label="Cuenta regresiva para el inicio">
            <div class="timer-cell">
              <span class="timer-value">{{ remaining().days }}</span>
              <span class="timer-label">Días</span>
            </div>
            <div class="timer-cell">
              <span class="timer-value">{{ remaining().hours }}</span>
              <span class="timer-label">Horas</span>
            </div>
            <div class="timer-cell">
              <span class="timer-value">{{ remaining().minutes }}</span>
              <span class="timer-label">Min</span>
            </div>
            <div class="timer-cell">
              <span class="timer-value">{{ remaining().seconds }}</span>
              <span class="timer-label">Seg</span>
            </div>
          </div>

          <div class="premiere-actions">
            <button type="button" class="btn btn-primary" (click)="shareBroadcast()">
              <span>{{ shared() ? 'Enlace copiado' : 'Compartir invitación' }}</span>
            </button>
          </div>
        </div>

        <div class="premiere-poster">
          <img
            class="poster-img"
            [src]="broadcast().thumbnailUrl || fallbackCover"
            [alt]="broadcast().title"
            fetchpriority="high"
            decoding="async" />
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }

    .premiere-section {
      padding: clamp(2rem, 4.5vw, 3.5rem) var(--public-section-x);
    }

    .premiere-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
      align-items: center;
      gap: clamp(2rem, 4vw, 3.5rem);
      max-width: 1200px;
      margin-inline: auto;
    }

    .premiere-main {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .premiere-kicker {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    .kicker-tag { color: var(--accent-gold-text); }
    .kicker-dot { color: var(--border-strong); }
    .kicker-series { color: var(--accent-eyebrow); }

    .premiere-title {
      margin: 0;
      color: var(--text-heading);
      font: 700 clamp(1.85rem, 3.2vw, 2.75rem)/1.1 var(--font-heading);
      letter-spacing: -0.028em;
      text-wrap: balance;
    }

    .premiere-meta {
      margin: 0;
      display: flex;
      align-items: center;
      gap: 0.55rem;
      flex-wrap: wrap;
      font-size: 0.9rem;
      color: var(--text-secondary);
    }

    .meta-strong { font-weight: 600; color: var(--text-heading); }

    .countdown-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      padding: var(--space-4) var(--space-2);
      border-radius: var(--radius-lg);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      max-width: 440px;
    }

    .timer-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-inline: var(--space-2);
    }

    .timer-cell + .timer-cell { border-left: 1px solid var(--border-subtle); }

    .timer-value {
      font: 700 clamp(1.45rem, 2.3vw, 1.95rem)/1 var(--font-heading);
      color: var(--text-heading);
      font-variant-numeric: tabular-nums;
    }

    .timer-label {
      font: 700 0.64rem/1 var(--font-heading);
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--accent-gold-text);
    }

    .premiere-actions { display: flex; flex-wrap: wrap; gap: var(--space-3); }

    .premiere-poster {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-canvas);
      box-shadow: var(--shadow-md);
    }

    .poster-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    @media (max-width: 960px) {
      .premiere-grid { grid-template-columns: 1fr; }
      .premiere-poster { order: -1; }
    }
  `]
})
export class LiveCountdownComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly broadcast = input.required<PublicBroadcast>();
  readonly shareClicked = output<void>();

  protected readonly fallbackCover = FALLBACK_LIVE_COVER;
  private readonly nowMs = signal(Date.now());
  protected readonly shared = signal(false);

  protected readonly remaining = computed(() => {
    const targetIso = this.broadcast().scheduledStartUtc;
    if (!targetIso) {
      return { days: '00', hours: '00', minutes: '00', seconds: '00' };
    }

    const diffSeconds = Math.max(0, Math.floor((new Date(targetIso).getTime() - this.nowMs()) / 1000));
    const days = Math.floor(diffSeconds / 86400);
    const hours = Math.floor((diffSeconds % 86400) / 3600);
    const minutes = Math.floor((diffSeconds % 3600) / 60);
    const seconds = diffSeconds % 60;

    const pad = (n: number) => String(n).padStart(2, '0');
    return { days: pad(days), hours: pad(hours), minutes: pad(minutes), seconds: pad(seconds) };
  });

  constructor() {
    const timer = setInterval(() => this.nowMs.set(Date.now()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  protected shareBroadcast(): void {
    const b = this.broadcast();
    const url = `${window.location.origin}/envivo/${b.slug}`;

    if (navigator.share) {
      void navigator.share({ title: b.title, text: b.description || b.title, url });
    } else {
      void navigator.clipboard?.writeText(url);
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 2000);
    }
    this.shareClicked.emit();
  }
}
