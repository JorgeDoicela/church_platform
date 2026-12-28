import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HeroShowcase } from '../models/landing.models';

@Component({
  selector: 'app-landing-hero',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero" aria-labelledby="landing-hero-title">
      <div class="hero-media" aria-hidden="true">
        <img
          class="hero-poster"
          [src]="hero().posterUrl"
          [alt]="hero().videoAlt"
          fetchpriority="high"
          decoding="async" />

        <video
          #heroVideo
          class="hero-video"
          [class.is-ready]="videoReady()"
          [src]="hero().videoUrl"
          [poster]="hero().posterUrl"
          autoplay
          muted
          playsinline
          preload="auto"
          (canplay)="videoReady.set(true)"
          (playing)="onVideoPlaying()"
          (pause)="isPlaying.set(false)"
          (ended)="onVideoEnded()">
        </video>

        <div class="hero-fade"></div>
      </div>

      <header class="hero-header">
        <p class="hero-eyebrow">{{ hero().eyebrow }}</p>
        <h1 id="landing-hero-title" class="hero-title">
          <span>{{ hero().title }}</span>
          @if (hero().titleAccent) {
            <span class="hero-title-accent">{{ hero().titleAccent }}</span>
          }
        </h1>
        @if (hero().subtitle) {
          <p class="hero-subtitle">{{ hero().subtitle }}</p>
        }

        <div class="hero-actions">
          @if (hero().ctaRoute; as route) {
            <a [routerLink]="route" class="btn btn-primary hero-cta">
              {{ hero().ctaLabel }}
            </a>
          } @else {
            <a [href]="hero().ctaHref" class="btn btn-primary hero-cta">
              {{ hero().ctaLabel }}
            </a>
          }

          @if (hero().secondaryCtaLabel && hero().secondaryCtaRoute; as secondaryRoute) {
            <a [routerLink]="secondaryRoute" class="hero-link">
              <span>{{ hero().secondaryCtaLabel }}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </a>
          }
        </div>
      </header>

      <button
        type="button"
        class="hero-media-toggle"
        [attr.aria-label]="isPlaying() ? 'Pausar video' : hasEnded() ? 'Volver a reproducir video' : 'Reproducir video'"
        [attr.title]="isPlaying() ? 'Pausar' : hasEnded() ? 'Volver a reproducir' : 'Reproducir'"
        (click)="togglePlayback()">
        @if (isPlaying()) {
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        } @else if (hasEnded()) {
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        } @else {
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5.5v13l11-6.5-11-6.5Z" />
          </svg>
        }
      </button>
    </section>
  `,
  styleUrl: './landing-hero.component.scss'
})
export class LandingHeroComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly videoRef = viewChild<ElementRef<HTMLVideoElement>>('heroVideo');

  readonly hero = input.required<HeroShowcase>();

  protected readonly videoReady = signal(false);
  protected readonly isPlaying = signal(true);
  protected readonly hasEnded = signal(false);

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      const video = this.videoRef()?.nativeElement;
      if (!video) {
        return;
      }

      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        video.pause();
        this.isPlaying.set(false);
        return;
      }

      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          this.isPlaying.set(false);
        });
      }
    });
  }

  protected onVideoPlaying(): void {
    this.videoReady.set(true);
    this.isPlaying.set(true);
    this.hasEnded.set(false);
  }

  protected onVideoEnded(): void {
    this.isPlaying.set(false);
    this.hasEnded.set(true);
  }

  protected togglePlayback(): void {
    const video = this.videoRef()?.nativeElement;
    if (!video) {
      return;
    }

    if (video.paused || video.ended) {
      if (video.ended || this.hasEnded()) {
        video.currentTime = 0;
        this.hasEnded.set(false);
      }
      video.play().catch(() => {
        this.isPlaying.set(false);
      });
    } else {
      video.pause();
    }
  }
}
