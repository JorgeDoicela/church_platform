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
  viewChild
} from '@angular/core';
import { QuoteShowcaseCard } from '../models/landing.models';

const DEFAULT_CARDS: readonly QuoteShowcaseCard[] = [
  {
    id: 'quote-card-1',
    imageUrl: '/images/landing/quote/quote-card-1.webp',
    imageAlt: 'Biblia de cuero azul marino con cinta dorada sobre lino claro'
  },
  {
    id: 'quote-card-2',
    imageUrl: '/images/landing/quote/quote-card-2.webp',
    imageAlt: 'Cuaderno de estudio bíblico con bolígrafo dorado y café sobre madera clara'
  },
  {
    id: 'quote-card-3',
    imageUrl: '/images/landing/quote/quote-card-3.webp',
    imageAlt: 'Interior luminoso del santuario con luz natural de mañana'
  },
  {
    id: 'quote-card-4',
    imageUrl: '/images/landing/quote/quote-card-4.webp',
    imageAlt: 'Manos sosteniendo ramas de olivo y espigas de trigo en luz cálida'
  }
];

@Component({
  selector: 'app-quote-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section #track class="quote-showcase" aria-labelledby="landing-quote-heading">
      <div #stage class="quote-stage">
        <div class="quote-copy">
          <h2 id="landing-quote-heading" class="quote-heading">{{ heading() }}</h2>
          <div class="quote-body">
            <blockquote class="quote-text">“{{ quoteText() }}”</blockquote>
            <p class="quote-author">— {{ attribution() }}</p>
          </div>
        </div>

        <div class="quote-cards" aria-hidden="true">
          @for (card of cards(); track card.id; let idx = $index) {
            <figure class="quote-card" [class]="'quote-card quote-card-' + idx">
              <img [src]="card.imageUrl" [alt]="card.imageAlt" loading="lazy" decoding="async" />
            </figure>
          }
        </div>
      </div>
    </section>
  `,
  styleUrl: './quote-banner.component.scss'
})
export class QuoteBannerComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly trackRef = viewChild<ElementRef<HTMLElement>>('track');
  private readonly stageRef = viewChild<ElementRef<HTMLElement>>('stage');

  readonly heading = input<string>('Gracia que preserva.');
  readonly quoteText = input.required<string>();
  readonly attribution = input.required<string>();
  readonly backgroundUrl = input<string>('');
  readonly cards = input<readonly QuoteShowcaseCard[]>(DEFAULT_CARDS);

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      const track = this.trackRef()?.nativeElement;
      const stage = this.stageRef()?.nativeElement;
      if (!track || !stage) {
        return;
      }

      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        stage.style.setProperty('--p', '1');
        stage.style.setProperty('--head-p', '1');
        stage.style.setProperty('--copy-p', '1');
        return;
      }

      let rafId: number | null = null;

      const updateProgress = (): void => {
        rafId = null;
        if (window.innerWidth < 900) {
          stage.style.setProperty('--p', '1');
          stage.style.setProperty('--head-p', '1');
          stage.style.setProperty('--copy-p', '1');
          return;
        }

        const rect = track.getBoundingClientRect();
        const scrollableDistance = Math.max(1, track.offsetHeight - window.innerHeight);
        const raw = -rect.top / scrollableDistance;
        const p = Math.min(1, Math.max(0, raw));
        const headP = Math.min(1, Math.max(0, (p - 0.08) / 0.26));
        const copyP = Math.min(1, Math.max(0, (p - 0.34) / 0.44));

        stage.style.setProperty('--p', p.toFixed(4));
        stage.style.setProperty('--head-p', headP.toFixed(4));
        stage.style.setProperty('--copy-p', copyP.toFixed(4));
      };

      const scheduleUpdate = (): void => {
        if (rafId === null) {
          rafId = window.requestAnimationFrame(updateProgress);
        }
      };

      updateProgress();
      window.addEventListener('scroll', scheduleUpdate, { passive: true });
      window.addEventListener('resize', scheduleUpdate, { passive: true });

      this.destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', scheduleUpdate);
        window.removeEventListener('resize', scheduleUpdate);
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
        }
      });
    });
  }
}
