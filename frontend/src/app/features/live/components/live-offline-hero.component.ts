import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PublicServiceSchedule } from '../../../shared/schedules/public-schedule.models';
import {
  formatTime12h,
  getDayLabel,
  parseTimeParts
} from '../../../shared/schedules/public-schedule.utils';
import { PublicSchedulesService } from '../../../shared/schedules/public-schedules.service';
import { PublicLiveChannel } from '../models/live.models';
import { LiveChannelsGridComponent } from './live-channels-grid.component';

interface NextRegularService {
  readonly label: string;
  readonly startDate: Date;
}

@Component({
  selector: 'app-live-offline-hero',
  standalone: true,
  imports: [LiveChannelsGridComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="live-editorial-stage public-section-tinted" aria-labelledby="offline-live-heading">
      <div class="public-container stage-inner">
        <header class="hero-header">
          <p class="hero-kicker font-heading">
            @if (nextService(); as next) {
              <span>{{ next.label }}</span>
            } @else {
              <span>TRANSMISIÓN EN VIVO</span>
            }
          </p>

          <h1 id="offline-live-heading" class="hero-title">
            <span>Próximo culto </span>
            <span class="hero-title-accent">en vivo</span>
          </h1>
        </header>

        @if (nextService()) {
          <div class="countdown-grid" aria-label="Cuenta regresiva al próximo culto en vivo">
            <div class="timer-cell">
              <span class="timer-num">{{ remaining().days }}</span>
              <span class="timer-unit">Días</span>
            </div>
            <div class="timer-cell">
              <span class="timer-num">{{ remaining().hours }}</span>
              <span class="timer-unit">Horas</span>
            </div>
            <div class="timer-cell">
              <span class="timer-num">{{ remaining().minutes }}</span>
              <span class="timer-unit">Min</span>
            </div>
            <div class="timer-cell">
              <span class="timer-num">{{ remaining().seconds }}</span>
              <span class="timer-unit">Seg</span>
            </div>
          </div>
        }

        <app-live-channels-grid [channels]="channels()" />
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }

    .live-editorial-stage {
      padding: clamp(2.5rem, 5vh, 3.75rem) var(--public-section-x) clamp(3.25rem, 6vw, 4.75rem);
      background: linear-gradient(180deg, var(--surface-card) 0%, var(--surface-canvas) 42%);
    }

    .stage-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: clamp(1.75rem, 3.4vh, 2.75rem);
    }

    .hero-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
    }

    .hero-kicker {
      margin: 0;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--accent-eyebrow);
    }

    .hero-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(2.1rem, 4vw, 3.35rem);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: -0.032em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .hero-title-accent {
      background: var(--accent-gold-gradient);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }

    .countdown-grid {
      width: 100%;
      max-width: 560px;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      padding-block: var(--space-2);
    }

    .timer-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding-inline: var(--space-2);
    }

    .timer-cell + .timer-cell {
      border-left: 1px solid var(--border-subtle);
    }

    .timer-num {
      font-family: var(--font-heading);
      font-size: clamp(1.85rem, 3.4vw, 2.75rem);
      font-weight: 700;
      line-height: 1;
      letter-spacing: -0.02em;
      color: var(--text-heading);
      font-variant-numeric: tabular-nums;
    }

    .timer-unit {
      font-family: var(--font-heading);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }
  `]
})
export class LiveOfflineHeroComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly publicSchedulesService = inject(PublicSchedulesService);
  private readonly nowMs = signal(Date.now());
  private readonly schedules = signal<readonly PublicServiceSchedule[]>([]);

  readonly channels = input<readonly PublicLiveChannel[]>([]);

  protected readonly liveSchedules = computed(() =>
    this.schedules().filter((s) => s.isLiveStreamed)
  );

  protected readonly nextService = computed<NextRegularService | null>(() =>
    computeNextLiveSchedule(new Date(this.nowMs()), this.liveSchedules())
  );

  protected readonly remaining = computed(() => {
    const next = this.nextService();
    if (!next) {
      return { days: '00', hours: '00', minutes: '00', seconds: '00' };
    }
    const diffSec = Math.max(0, Math.floor((next.startDate.getTime() - this.nowMs()) / 1000));
    const days = Math.floor(diffSec / 86400);
    const hours = Math.floor((diffSec % 86400) / 3600);
    const minutes = Math.floor((diffSec % 3600) / 60);
    const seconds = diffSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return { days: pad(days), hours: pad(hours), minutes: pad(minutes), seconds: pad(seconds) };
  });

  constructor() {
    const timer = setInterval(() => this.nowMs.set(Date.now()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  ngOnInit(): void {
    this.publicSchedulesService
      .listPublic()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => this.schedules.set(items),
        error: () => this.schedules.set([])
      });
  }
}

function computeNextLiveSchedule(
  now: Date,
  schedules: readonly PublicServiceSchedule[]
): NextRegularService | null {
  if (schedules.length === 0) {
    return null;
  }

  let best: NextRegularService | null = null;

  for (const s of schedules) {
    const { hour, minute } = parseTimeParts(s.startTime);
    const label = `${getDayLabel(s.dayOfWeek, false).toUpperCase()} · ${formatTime12h(s.startTime)}`;
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hour,
      minute,
      0,
      0
    );

    const deltaDays = (s.dayOfWeek - candidate.getDay() + 7) % 7;
    candidate.setDate(candidate.getDate() + deltaDays);

    if (candidate.getTime() <= now.getTime()) {
      candidate.setDate(candidate.getDate() + 7);
    }

    if (!best || candidate.getTime() < best.startDate.getTime()) {
      best = { label, startDate: candidate };
    }
  }

  return best;
}
